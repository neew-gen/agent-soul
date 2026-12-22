#!/usr/bin/env node
/**
 * Finds the user's remarks that did not become a rule and reminds the agent about them.
 *
 * Claude Code runs it as a `UserPromptSubmit` hook. It reads only the new part of the session log, so it costs no
 * tokens until something is found. The last remark of a finished session is picked up by the next session in the same folder.
 *
 *   node ~/.agents/hooks/missed-remarks.mjs on | off | status
 *   node ~/.agents/hooks/missed-remarks.mjs scan <session.jsonl>   # print what would be found, remember nothing
 *
 * State lives in `~/.agents/remarks.local/`, which git ignores.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const STATE_DIR = join(homedir(), '.agents/remarks.local');
const OFF_FILE = join(STATE_DIR, 'off');
const SINCE_FILE = join(STATE_DIR, 'since');
const SEEN_FILE = join(STATE_DIR, 'seen');
/** Another session that wrote its log more recently than this may still be working on the remark. */
const IDLE_MS = 30 * 60 * 1000;
/** A log is read from its end when the unread part is larger: the hook must not delay the user's message. */
const MAX_READ_BYTES = 32 * 1024 * 1024;
const MAX_SHOWN = 5;
const QUOTE_LENGTH = 300;

/** Signs of a remark about how the agent works. Plain "не надо" or "всегда" mostly belong to feature requests. */
export const REMARK = new RegExp(
  [
    'я (?:же |уже |тебе |тебя )*(?:просил|говорил|сказал|писал|объяснял)\\p{L}*',
    '(?:мы|с тобой) же (?:договор|решил|обсужд)\\p{L}*',
    '(?:не просил|никто не просил|кто (?:тебя )?просил)\\p{L}*',
    '(?:почему|зачем|чего|что ж|ч[её]) (?:же )?ты',
    'ты (?:же )?(?:опять|снова|вечно|постоянно|забыл|проигнорировал|не (?:проверил|протестировал|посмотрел|прочитал|сделал|учел|учёл))\\p{L}*',
    '(?:опять|снова) ты',
    'сколько (?:можно|раз)',
    'запомни|на будущее|впредь|(?:почему|зачем) каждый раз',
    'больше (?:так |никогда )?не (?:делай|трогай|пиши|предлагай|спрашивай|меняй|запускай|добавляй|используй|коммить)\\p{L}*',
    '(?:всегда|никогда не|обязательно) (?:сначала |сам |сразу )?(?:делай|проверяй|пиши|показывай|запускай|спрашивай|используй|предлагай|тестируй|отвечай|открывай|присылай|коммить)\\p{L}*',
    'так (?:делать )?(?:нельзя|не делай)\\p{L}*',
    'по правилам (?:проекта )?[^.]{0,40}нельзя|нарушил\\p{L}* правил\\p{L}*',
    'i (?:already )?(?:told|asked) you|(?:why|how come) (?:did|do|are) you|from now on|next time',
  ]
    .map((sign) => `(?<!\\p{L})(?:${sign})(?!\\p{L})`)
    .join('|'),
  'iu',
);

/** Files that hold rules and lessons: writing to one of them means that the remark was recorded. */
const RULE_FILE = /\.agents\/|\/memory\/|CLAUDE(?:\.local)?\.md|AGENTS\.md|CODE-STYLE\.md|\.(?:claude|cursor)\/(?:rules|skills)\//;

const readNumber = (path) => (existsSync(path) ? Number(readFileSync(path, 'utf8')) || 0 : 0);
const normalize = (text) => text.replace(/\s+/g, ' ').trim();
const toHash = (remark) => createHash('sha1').update(`${remark.at} ${remark.text}`).digest('hex');
const toText = (content) => {
  if (typeof content === 'string') return normalize(content);
  return Array.isArray(content) ? normalize(content.filter(({ type }) => type === 'text').map(({ text }) => text).join(' ')) : '';
};
const parseLine = (line) => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

/** Whole lines from `offset` to the last line break; a half-written last line waits for the next run. */
const readNewPart = (path, offset) => {
  const file = openSync(path, 'r');
  try {
    const { size } = fstatSync(file);
    const start = Math.max(offset <= size ? offset : 0, size - MAX_READ_BYTES);
    const buffer = Buffer.alloc(size - start);
    readSync(file, buffer, 0, buffer.length, start);
    const end = buffer.lastIndexOf(10) + 1;
    return { text: buffer.toString('utf8', 0, end), nextOffset: start + end };
  } finally {
    closeSync(file);
  }
};

/** Words the user typed. Pasted instructions of other agents, tool results and summaries have another origin. */
export const getUserText = (entry) => {
  if (entry.isSidechain) return '';
  if (entry.type === 'user' && entry.origin?.kind === 'human' && !entry.isMeta) return toText(entry.message?.content);
  const queued = entry.type === 'attachment' && entry.attachment?.type === 'queued_command' ? entry.attachment : null;
  return queued?.commandMode === 'prompt' && queued.origin?.kind === 'human' ? toText(queued.prompt) : '';
};

const isRecording = (entry) =>
  entry.type === 'assistant' &&
  Array.isArray(entry.message?.content) &&
  entry.message.content.some(({ type, name, input }) => {
    if (type !== 'tool_use') return false;
    if (name === 'Skill') return input?.skill === 'adopt-rule';
    if (name === 'Bash') return /rule-log\.md/.test(input?.command ?? '') && />>|sed -i|tee /.test(input.command);
    return /^(?:Edit|MultiEdit|Write)$/.test(name) && RULE_FILE.test(input?.file_path ?? '');
  });

/** Remarks whose turn ended without a write to a rule file. */
const findMissed = (text, since = 0) => {
  const remarks = [];
  let turn = [];
  for (const line of text.split('\n')) {
    if (!/"(?:human|tool_use)"/.test(line)) continue;
    const entry = parseLine(line);
    if (!entry) continue;
    const userText = getUserText(entry);
    if (userText) {
      // A message sent while the agent works belongs to the same turn, so a later record covers both.
      if (entry.type === 'user') turn = [];
      if (Date.parse(entry.timestamp) < since || !REMARK.test(userText)) continue;
      const remark = { text: userText, at: entry.timestamp, isRecorded: false };
      turn.push(remark);
      remarks.push(remark);
    } else if (isRecording(entry)) {
      turn.forEach((remark) => (remark.isRecorded = true));
    }
  }
  return remarks.filter(({ isRecorded }) => !isRecorded);
};

/** The quote starts a little before the sign, because dictated messages are long. */
const toQuote = (text) => {
  const start = Math.max(0, text.search(REMARK) - QUOTE_LENGTH / 3);
  const quote = text.slice(start, start + QUOTE_LENGTH);
  return `${start ? '…' : ''}${quote}${start + QUOTE_LENGTH < text.length ? '…' : ''}`;
};

/** Where the message being sent now starts, if the log already has it: its turn is not over, so the next run reads it. */
const findCurrentLine = (text, currentPrompt) => {
  if (!currentPrompt) return -1;
  const lastUserLine = text.lastIndexOf('"origin":{"kind":"human"');
  if (lastUserLine < 0) return -1;
  const start = text.lastIndexOf('\n', lastUserLine) + 1;
  const entry = parseLine(text.slice(start, text.indexOf('\n', start)));
  return entry && getUserText(entry) === currentPrompt ? start : -1;
};

const takeMissed = (path, since, currentPrompt) => {
  const offsetFile = join(STATE_DIR, basename(path, '.jsonl'));
  const { text, nextOffset } = readNewPart(path, readNumber(offsetFile));
  const current = findCurrentLine(text, currentPrompt);
  const finished = current < 0 ? text : text.slice(0, current);
  writeFileSync(offsetFile, String(nextOffset - Buffer.byteLength(text.slice(finished.length))));
  return findMissed(finished, since);
};

const findFinishedSessions = (currentPath, since) => {
  const folder = dirname(currentPath);
  return readdirSync(folder)
    .filter((name) => name.endsWith('.jsonl') && name !== basename(currentPath))
    .map((name) => ({ path: join(folder, name), stats: statSync(join(folder, name)) }))
    .filter(({ stats }) => stats.mtimeMs > since && Date.now() - stats.mtimeMs > IDLE_MS)
    .filter(({ path, stats }) => readNumber(join(STATE_DIR, basename(path, '.jsonl'))) < stats.size)
    .map(({ path }) => path);
};

const runHook = () => {
  const { transcript_path: transcript, prompt = '' } = JSON.parse(readFileSync(0, 'utf8'));
  if (existsSync(OFF_FILE) || !transcript) return;
  mkdirSync(STATE_DIR, { recursive: true });
  // History before the first run is not raised: old remarks were sorted by hand.
  if (!existsSync(SINCE_FILE)) writeFileSync(SINCE_FILE, String(Date.now()));
  const since = readNumber(SINCE_FILE);

  const missed = [
    ...(existsSync(transcript) ? takeMissed(transcript, since, normalize(prompt)) : []),
    ...findFinishedSessions(transcript, since).flatMap((path) => takeMissed(path, since, '')),
  ];
  // A resumed or forked session copies old messages into a new log.
  const seen = new Set(existsSync(SEEN_FILE) ? readFileSync(SEEN_FILE, 'utf8').split('\n') : []);
  const fresh = missed.filter((remark) => !seen.has(toHash(remark))).slice(-MAX_SHOWN);
  if (!fresh.length) return;
  appendFileSync(SEEN_FILE, fresh.map((remark) => `${toHash(remark)}\n`).join(''));

  const additionalContext = [
    "Automatic check of the session log: these earlier messages of the user look like remarks about the agent's work, and no rule was written after them.",
    ...fresh.map(({ text }) => `- «${toQuote(text)}»`),
    'Answer the current message first. Then, in the same turn, decide for each one by the `adopt-rule` skill, section "A remark from the user".',
    'A real lesson → record it and say so in one line. A feature request, a change of mind or an already recorded lesson → skip it silently.',
  ].join('\n');
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } }));
};

const main = ([command, argument]) => {
  if (command === 'scan') {
    const found = findMissed(readFileSync(argument, 'utf8'));
    console.log(found.map(({ at, text }) => `${at}  ${toQuote(text)}`).join('\n') || 'Nothing found.');
  } else if (command === 'off') {
    mkdirSync(STATE_DIR, { recursive: true });
    writeFileSync(OFF_FILE, '');
    console.log('off');
  } else if (command === 'on') {
    rmSync(OFF_FILE, { force: true });
    console.log('on');
  } else if (command === 'status') {
    console.log(existsSync(OFF_FILE) ? 'off' : 'on');
  } else {
    // A broken check must never stop the user's message.
    try {
      runHook();
    } catch (error) {
      console.error(`missed-remarks: ${error.message}`);
    }
  }
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
