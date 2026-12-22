#!/usr/bin/env node
/**
 * Remembers how often each skill of the set is used and whether it helps. Claude Code deletes session logs after about a month,
 * so the counts are moved out of them in time.
 *
 *   collect                                       read the new session logs into usage/log.jsonl
 *   report                                        collect, then a table of all skills and what stands out
 *   checked <skill> <found> <fixed>               result of a check, written by coverage.sh
 *   outcome <skill> helped|useless|harmful "why"  a judgement with a fact behind it
 *
 * Only skill names, dates, numbers and hashes of the session and project are kept. No messages and no project names.
 * `checked` and `outcome` wait in usage.local/, which git ignores, until the next `collect`.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REMARK, getUserText } from '../hooks/missed-remarks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = process.env.USAGE_DIR ?? join(ROOT, 'usage');
const LOG = join(DATA, 'log.jsonl');
const STATE = join(DATA, 'state.json');
const INBOX = join(process.env.USAGE_DIR ?? join(ROOT, 'usage.local'), 'inbox.jsonl');
const SESSIONS = process.env.SESSIONS_DIR ?? join(homedir(), '.claude/projects');
const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 30;
const UNUSED_DAYS = 60;
const LOG_LIFE_DAYS = 30;
/** A remark this many user messages after a skill is put down to it. */
const REMARK_REACH = 3;
const MIN_USES = 5;
/** A command that opens more skills at once is work on the set, not use of a skill. */
const MAX_OPENED = 2;
const VERDICTS = ['helped', 'useless', 'harmful'];

const toHash = (text) => createHash('sha1').update(text).digest('hex').slice(0, 8);
const readJsonLines = (path) => (existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : []);
const listDir = (path) => (existsSync(path) ? readdirSync(path) : []);

const listSkills = () => {
  const folders = ['skills', ...listDir(join(ROOT, 'packs')).map((pack) => `packs/${pack}/skills`)];
  return folders.flatMap((folder) => listDir(join(ROOT, folder)).filter((name) => existsSync(join(ROOT, folder, name, 'SKILL.md'))).map((name) => ({ name, path: join(ROOT, folder, name, 'SKILL.md') })));
};

/** Skills one tool call uses. Writing to a skill or opening several of them is maintenance. */
const findUses = ({ name, input }, skills) => {
  if (name === 'Skill') return skills.has(input?.skill) ? [{ skill: input.skill, how: 'call' }] : [];
  const text = name === 'Read' ? input?.file_path : name === 'Bash' ? input?.command : '';
  if (!text?.includes('SKILL.md') || /sed -i|>\s*\S*SKILL\.md|\*\/SKILL\.md/.test(text)) return [];
  const opened = [...new Set([...text.matchAll(/\.(?:agents|claude)\/(?:packs\/[\w-]+\/)?skills\/([\w-]+)\/SKILL\.md/g)].map(([, skill]) => skill))];
  return opened.length > MAX_OPENED ? [] : opened.filter((skill) => skills.has(skill)).map((skill) => ({ skill, how: 'read' }));
};

const readSession = (path, skills) => {
  const project = toHash(relative(SESSIONS, path).split('/')[0]);
  const session = toHash(basename(path));
  const uses = [];
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!/"kind":"human"|"Skill"|SKILL\.md/.test(line)) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const userText = getUserText(entry);
    if (userText) {
      for (const use of uses) {
        use.messages += 1;
        if (use.messages <= REMARK_REACH && REMARK.test(userText)) use.remark = true;
      }
    }
    if (entry.type !== 'assistant' || !Array.isArray(entry.message?.content)) continue;
    for (const use of entry.message.content.filter(({ type }) => type === 'tool_use').flatMap((call) => findUses(call, skills))) {
      // The same skill is often reopened in one session to look something up.
      if (use.how === 'read' && uses.some(({ skill }) => skill === use.skill)) continue;
      uses.push({ at: entry.timestamp, ...use, session, project, remark: false, messages: 0 });
    }
  }
  return uses.map(({ messages, ...use }) => use);
};

const collect = () => {
  const skills = new Set(listSkills().map(({ name }) => name));
  const { collectedAt = 0 } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
  const startedAt = Date.now();
  // A resumed or forked session copies old lines into a new log, so time and skill make the key, not the session.
  const records = new Map(readJsonLines(LOG).map((record) => [`${record.at} ${record.skill} ${record.how}`, record]));
  const logs = listDir(SESSIONS).length ? readdirSync(SESSIONS, { recursive: true }).filter((file) => file.endsWith('.jsonl')) : [];
  const fresh = logs.map((file) => join(SESSIONS, file)).filter((path) => statSync(path).mtimeMs > collectedAt);
  for (const record of [...fresh.flatMap((path) => readSession(path, skills)), ...readJsonLines(INBOX)]) {
    const key = `${record.at} ${record.skill} ${record.how}`;
    records.set(key, { ...record, remark: record.remark || records.get(key)?.remark || false });
  }
  mkdirSync(DATA, { recursive: true });
  const sorted = [...records.values()].sort((a, b) => a.at.localeCompare(b.at));
  writeFileSync(LOG, sorted.map((record) => `${JSON.stringify(record)}\n`).join(''));
  writeFileSync(STATE, `${JSON.stringify({ collectedAt: startedAt })}\n`);
  rmSync(INBOX, { force: true });
  if (collectedAt && startedAt - collectedAt > LOG_LIFE_DAYS * DAY_MS) console.log(`Warning: ${LOG_LIFE_DAYS}+ days since the last collect, some logs may be gone.`);
  console.log(`${fresh.length} logs read, ${sorted.length} records in total.`);
  return sorted;
};

const report = () => {
  const records = collect();
  if (!records.length) return;
  const now = Date.now();
  const age = (at) => (now - Date.parse(at)) / DAY_MS;
  const history = age(records[0].at);
  const signals = [];
  const rows = listSkills().map(({ name, path }) => {
    const own = records.filter(({ skill }) => skill === name);
    const uses = own.filter(({ how }) => how === 'call' || how === 'read');
    const checks = own.filter(({ how }) => how === 'checked');
    const outcomes = own.filter(({ how }) => how === 'outcome');
    const sum = (key) => checks.reduce((total, check) => total + check[key], 0);
    const remarks = uses.filter(({ remark }) => remark).length;
    const bad = outcomes.filter(({ verdict }) => verdict !== 'helped');
    const last = [...uses, ...checks].map(({ at }) => at).sort().at(-1);
    const known = Math.min(history, (now - statSync(path).birthtimeMs) / DAY_MS);
    if (known >= UNUSED_DAYS && (!last || age(last) >= UNUSED_DAYS)) signals.push(`${name}: not used for ${UNUSED_DAYS}+ days`);
    if (checks.length >= MIN_USES && !sum('found')) signals.push(`${name}: ${checks.length} checks, nothing found`);
    if (uses.length >= MIN_USES && remarks / uses.length >= 0.3) signals.push(`${name}: a remark from the user soon after ${remarks} of ${uses.length} uses`);
    if (bad.length) signals.push(...bad.map(({ at, verdict, why }) => `${name}: ${verdict}, ${at.slice(0, 10)}: ${why}`));
    return {
      total: uses.length,
      cells: [name, uses.filter(({ at }) => age(at) <= RECENT_DAYS).length, uses.length, last?.slice(0, 10) ?? '–', new Set(uses.map(({ project }) => project)).size, checks.length ? `${checks.length}: ${sum('found')} found, ${sum('fixed')} fixed` : '–', remarks],
    };
  });
  console.log(`History since ${records[0].at.slice(0, 10)}. Cursor and cloud sessions are not counted.\n`);
  console.log(`| Skill | ${RECENT_DAYS} days | All | Last | Folders | Checks | Remarks after |\n|---|---|---|---|---|---|---|`);
  console.log(rows.sort((a, b) => b.total - a.total).map(({ cells }) => `| ${cells.join(' | ')} |`).join('\n'));
  console.log(`\n${signals.length ? `Stands out:\n${signals.map((signal) => `- ${signal}`).join('\n')}` : 'Nothing stands out.'}`);
  if (history < UNUSED_DAYS) console.log(`Unused skills are named after ${UNUSED_DAYS} days of history, now ${Math.floor(history)}.`);
};

const remember = (record) => {
  if (!listSkills().some(({ name }) => name === record.skill)) throw new Error(`no such skill in the set: ${record.skill}`);
  mkdirSync(dirname(INBOX), { recursive: true });
  appendFileSync(INBOX, `${JSON.stringify({ at: new Date().toISOString(), ...record })}\n`);
};

const [command, skill, first, second] = process.argv.slice(2);
try {
  if (command === 'collect') collect();
  else if (command === 'report') report();
  else if (command === 'checked' && /^\d+$/.test(first) && /^\d+$/.test(second)) remember({ skill, how: 'checked', found: Number(first), fixed: Number(second) });
  else if (command === 'outcome' && VERDICTS.includes(first) && second) remember({ skill, how: 'outcome', verdict: first, why: second });
  else throw new Error('usage: collect | report | checked <skill> <found> <fixed> | outcome <skill> helped|useless|harmful "why"');
} catch (error) {
  console.error(`skill-usage: ${error.message}`);
  process.exitCode = 1;
}
