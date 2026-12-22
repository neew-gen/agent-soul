#!/usr/bin/env node
// Summarizes local Claude Code activity for a calendar day in local time (or N days). Read-only.
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';

const MIN = 60_000;
const LEAD_IN = 3 * MIN; // time to write the first message of a block
const CLAUDE_GAP = 10 * MIN; // a longer silence is waiting, not work
const MAX_PROMPTS = 25; // per session, only in reports longer than a day

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readOptions() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        days: { type: 'string', default: '1' },
        break: { type: 'string', default: '30' },
      },
    });
  } catch (error) {
    fail(error.message);
  }
  const { values, positionals } = parsed;
  const int = (name, min, max) => {
    const n = Number(values[name]);
    if (!Number.isInteger(n) || n < min || n > max) fail(`--${name} must be an integer from ${min} to ${max}`);
    return n;
  };
  return {
    day: positionals[0] ?? 'today',
    days: int('days', 1, 366),
    breakMs: int('break', 1, 240) * MIN,
  };
}

/** N calendar days ending with `day`, midnight to midnight; Date's constructor keeps it right across DST changes. */
function resolveRange({ day, days }) {
  const now = new Date();
  let [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  if (day === 'yesterday') {
    d -= 1;
  } else if (day !== 'today') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    if (!match) fail(`Unknown day "${day}": use today, yesterday or YYYY-MM-DD`);
    [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
    const check = new Date(y, m, d);
    if (check.getMonth() !== m || check.getDate() !== d) fail(`No such date: ${day}`);
  }
  return { start: +new Date(y, m, d - days + 1), end: Math.min(+new Date(y, m, d + 1), Date.now()) };
}

/** Session logs touched since `start`, oldest first so a fork's copied history stays with the original. */
function findLogs(root, start) {
  if (!existsSync(root)) fail(`No Claude Code logs at ${root}`);
  return readdirSync(root, { recursive: true })
    .filter((p) => p.endsWith('.jsonl'))
    .map((p) => {
      const path = join(root, p);
      const { mtimeMs, birthtimeMs } = statSync(path);
      const parts = p.split('/');
      return { path, mtimeMs, birthtimeMs, parts, id: basename(parts[1] ?? '', '.jsonl'), main: parts.length === 2 };
    })
    .filter((f) => f.mtimeMs >= start && (f.main || f.parts.includes('subagents')))
    .sort((a, b) => a.birthtimeMs - b.birthtimeMs);
}

function plainText(content) {
  const text =
    typeof content === 'string'
      ? content
      : (content ?? []).map((b) => (b.type === 'text' ? b.text : b.type === 'image' ? '[image]' : '')).join(' ');
  return text
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, ' ')
    .replace(/<pasted_content[\s\S]*?<\/pasted_content[^>]*>/g, ' [pasted text] ')
    .replace(/\s+/g, ' ')
    .trim();
}

const clip = (text, max) => (text.length > max ? `${text.slice(0, max)}…` : text);

/** A message the user wrote, including one queued while Claude was working. */
function humanPrompt(entry) {
  if (entry.type === 'attachment') {
    const a = entry.attachment;
    if (a?.type !== 'queued_command' || a.origin?.kind !== 'human') return null;
    return { key: a.source_uuid ?? entry.uuid, at: Date.parse(a.timestamp ?? entry.timestamp), text: plainText(a.prompt) };
  }
  if (entry.type !== 'user' || entry.isMeta || entry.isCompactSummary || entry.isSidechain) return null;
  const content = entry.message?.content;
  const typed = entry.origin ? entry.origin.kind === 'human' : ['sdk', 'typed'].includes(entry.promptSource);
  if (!typed || (Array.isArray(content) && content.some((b) => b.type === 'tool_result'))) return null;
  const raw = plainText(content);
  if (!raw.startsWith('<wake ')) return raw ? { key: entry.uuid, at: Date.parse(entry.timestamp), text: raw } : null;
  // Message from a project chat: only the part a person wrote counts, at the time they sent it.
  const sent = [...raw.matchAll(/<message ([^>]*)>(.*?)<\/message>/g)].filter(
    ([, attrs]) => attrs.includes('trigger="true"') && attrs.includes('from="human"'),
  );
  if (!sent.length) return null;
  const sentAt = Date.parse(/sent-at="([^"]+)"/.exec(sent.at(-1)[1])?.[1] ?? entry.timestamp);
  return { key: entry.uuid, at: sentAt, text: sent.map((m) => m[2]).join(' ') };
}

async function readLog(file, range, sessions, seen) {
  const session = sessions.get(file.id) ?? {
    id: file.id, title: '', cwds: new Map(), prompts: [], work: [], userMs: 0,
  };
  sessions.set(file.id, session);
  let previous = null;
  for await (const line of createInterface({ input: createReadStream(file.path), crlfDelay: Infinity })) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // the last line of a live session may be half written
    }
    if (entry.type === 'custom-title' && file.main) session.title = entry.customTitle;
    if (!['user', 'assistant', 'attachment'].includes(entry.type)) continue;

    const at = Date.parse(entry.timestamp);
    const duplicate = seen.has(entry.uuid);
    seen.add(entry.uuid);
    const inRange = at >= range.start && at < range.end;

    const prompt = file.main ? humanPrompt(entry) : null;
    if (prompt && prompt.at >= range.start && prompt.at < range.end) {
      const queued = entry.type === 'attachment';
      if (!duplicate && !(queued && seen.has(prompt.key))) session.prompts.push({ at: prompt.at, text: prompt.text });
      if (queued) seen.add(prompt.key);
    }

    const byClaude = entry.type === 'assistant' || (entry.type === 'user' && entry.toolUseResult !== undefined);
    if (byClaude && inRange && !duplicate) {
      if (previous !== null && at > previous && at - previous <= CLAUDE_GAP) {
        session.work.push([Math.max(previous, range.start), at]);
      }
      if (entry.cwd) session.cwds.set(entry.cwd, (session.cwds.get(entry.cwd) ?? 0) + 1);
      const reply = file.main && entry.type === 'assistant' ? plainText(entry.message?.content) : '';
      // The last text before the next prompt is the outcome of this one.
      if (reply && session.prompts.length) session.prompts.at(-1).reply = reply;
    }
    if (entry.type !== 'attachment') previous = at;
  }
}

function mergedLength(intervals) {
  let total = 0;
  let reached = -Infinity;
  for (const [from, to] of [...intervals].sort((a, b) => a[0] - b[0])) {
    total += Math.max(0, to - Math.max(from, reached));
    reached = Math.max(reached, to);
  }
  return total;
}

/** Splits the user's messages into blocks; each gap is credited to the session of the message that ends it. */
function userBlocks(sessions, breakMs) {
  const prompts = sessions.flatMap((s) => s.prompts.map((p) => ({ at: p.at, session: s }))).sort((a, b) => a.at - b.at);
  const blocks = [];
  for (const { at, session } of prompts) {
    const block = blocks.at(-1);
    if (block && at - block.to <= breakMs) {
      session.userMs += at - block.to;
      block.to = at;
    } else {
      session.userMs += LEAD_IN;
      blocks.push({ from: at - LEAD_IN, to: at });
    }
  }
  return blocks;
}

function git(cwd, ...args) {
  try {
    return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function findCommits(cwds, range) {
  const commits = new Map();
  for (const cwd of cwds) {
    const email = existsSync(cwd) ? git(cwd, 'config', 'user.email') : '';
    if (!email) continue;
    const log = git(cwd, 'log', '--branches', 'HEAD', '--no-merges', '--fixed-strings', `--author=${email}`,
      `--since=${new Date(range.start).toISOString()}`, `--until=${new Date(range.end - 1000).toISOString()}`,
      '--format=%H%x09%ct%x09%s');
    const repo = basename(git(cwd, 'rev-parse', '--show-toplevel'));
    for (const row of log.split('\n').filter(Boolean)) {
      const [hash, seconds, subject] = row.split('\t');
      if (!commits.has(hash)) commits.set(hash, { repo, hash: hash.slice(0, 9), at: seconds * 1000, subject });
    }
  }
  return [...commits.values()].sort((a, b) => a.at - b.at);
}

const pad = (n) => String(n).padStart(2, '0');
const stamp = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const duration = (ms) => {
  const minutes = Math.round(ms / MIN);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}m`;
};
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

const options = readOptions();
const range = resolveRange(options);
const byId = new Map();
const seen = new Set();
const root = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects');
for (const file of findLogs(root, range.start)) await readLog(file, range, byId, seen);

const sessions = [...byId.values()].filter((s) => s.prompts.length || s.work.length);
const out = [`Period: ${stamp(range.start)} → ${stamp(range.end)} (local time, now ${stamp(Date.now())})`];
if (!sessions.length) {
  console.log([...out, 'No Claude Code activity in this period.'].join('\n'));
  process.exit(0);
}

const blocks = userBlocks(sessions, options.breakMs);
const commits = findCommits(new Set(sessions.flatMap((s) => [...s.cwds.keys()])), range);
const allWork = sessions.flatMap((s) => s.work);

out.push(
  `User time (estimate): ${duration(sum(blocks, (b) => b.to - b.from))}`,
  `User blocks (breaks over ${options.breakMs / MIN}m split them): ${blocks.map((b) => `${stamp(b.from)}–${stamp(b.to).slice(11)}`).join(', ') || 'none'}`,
  `Claude time: ${duration(mergedLength(allWork))} wall clock, ${duration(sum(sessions, (s) => mergedLength(s.work)))} summed over sessions`,
  `Sessions: ${sessions.length}; user messages: ${sum(sessions, (s) => s.prompts.length)}; commits: ${commits.length}`,
);

out.push('', '## Commits', ...(commits.length ? commits.map((c) => `- ${stamp(c.at)} ${c.repo} ${c.hash} ${c.subject}`) : ['none']));

for (const s of sessions.sort((a, b) => b.userMs - a.userMs)) {
  const cwd = [...s.cwds].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const project = cwd.includes('/scratch-workspaces/') ? '(no project)' : cwd.replace(homedir(), '~') || '(unknown)';
  const prompts = s.prompts.sort((a, b) => a.at - b.at);
  // A long period keeps both ends of a session: the task is set at the start, the outcome is at the end.
  const short = options.days > 1 && prompts.length > MAX_PROMPTS;
  const head = short ? prompts.slice(0, 10) : prompts;
  const tail = short ? prompts.slice(10 - MAX_PROMPTS) : [];
  const show = (p) => `- ${stamp(p.at).slice(5)} ${clip(p.text, 300)}${p.reply ? `\n  → ${clip(p.reply, options.days > 1 ? 200 : 500)}` : ''}`;
  out.push(
    '',
    `## ${s.title || clip(prompts[0]?.text ?? s.id, 70)}`,
    `Project: ${project}; session ${s.id}`,
    `User time ${duration(s.userMs)}; Claude ${duration(mergedLength(s.work))}; messages ${prompts.length}`,
    'User messages (→ how Claude\'s answer to it ended):',
    ...head.map(show),
    ...(tail.length ? [`- … ${prompts.length - MAX_PROMPTS} more …`, ...tail.map(show)] : []),
    `Last reply in full: ${clip(prompts.at(-1)?.reply ?? '', 700) || 'none'}`,
  );
}
console.log(out.join('\n'));
