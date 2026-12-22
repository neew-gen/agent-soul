#!/usr/bin/env node
/**
 * Cheap first step of the radar: what changed in the sources since they were last read. Text only, nothing is installed.
 *
 *   scan                     changes of every source since its own mark; a source that did not answer keeps its mark
 *   notes <id> [--tag <t>]   release notes since the mark, or of one release; for commits and feeds the whole list
 *   mark                     move the marks to the last scan. Only after the findings are written down
 *
 * A commit may be merged long after it was made, so commits and feed entries are compared with the ones already seen, not by date.
 * Marks live in radar/state.json, so a skipped week is read later instead of being lost. Needs `gh` and Node.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const FOLDER = process.env.RADAR_DIR ?? join(homedir(), '.agents/radar');
const STATE = join(FOLDER, 'state.json');
const FIRST_LOOK_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE = 100;
const MAX_PAGES = 10;
/** A commit older than this when it is merged is missed. */
const LOOK_BACK_DAYS = 90;
const SHOWN = 25;
const NOTES_LENGTH = 6000;
const PRERELEASE = /alpha|beta|canary|nightly|rc\b/i;

const { sources } = JSON.parse(readFileSync(fileURLToPath(new URL('../sources.json', import.meta.url)), 'utf8'));
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { marks: {}, scan: null };
const save = () => {
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
};
const stop = (message) => {
  console.error(`radar: ${message}`);
  process.exit(2);
};
const sinceOf = (id) => state.marks[id] ?? new Date(Date.now() - FIRST_LOOK_DAYS * DAY_MS).toISOString();
const seenOf = (id) => (state.seen?.[id] ? new Set(state.seen[id]) : undefined);
const oneLine = (text) => text.replace(/\s+/g, ' ').trim().slice(0, 140);

const api = async (path) => JSON.parse((await run('gh', ['api', path], { maxBuffer: 64 * 1024 ** 2, timeout: 30_000 })).stdout);

/** Reads pages until `isEnough` or the end of the list. */
const readPages = async (path, isEnough = () => false) => {
  const list = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const part = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=${PAGE}&page=${page}`);
    list.push(...part);
    if (part.length < PAGE || isEnough(part)) return { list, isCut: false };
  }
  return { list, isCut: true };
};

const readReleases = async ({ repo, tags }, since) => {
  const { list, isCut } = await readPages(`repos/${repo}/releases`, (part) => part.every(({ draft, published_at: date }) => !draft && date <= since));
  const fresh = list.filter(({ draft, published_at: date, tag_name: tag }) => !draft && date > since && (!tags || new RegExp(tags).test(tag)));
  return { items: fresh.map((item) => ({ date: item.published_at, text: item.tag_name, isMinor: item.prerelease || PRERELEASE.test(item.tag_name), body: item.body ?? '' })), isCut };
};

const readCommits = async ({ id, repo, paths }, since) => {
  const seen = seenOf(id);
  const from = new Date(Date.parse(since) - LOOK_BACK_DAYS * DAY_MS).toISOString();
  const found = new Map();
  let isCut = false;
  for (const path of paths) {
    const part = await readPages(`repos/${repo}/commits?since=${from}&path=${encodeURIComponent(path)}`);
    isCut ||= part.isCut;
    for (const { sha, commit } of part.list) found.set(sha.slice(0, 12), { date: commit.committer.date, text: `${sha.slice(0, 7)} ${oneLine(commit.message.split('\n')[0])}` });
  }
  return { items: [...found].filter(([key, { date }]) => (seen ? !seen.has(key) : date > since)).map(([, item]) => item), isCut, keys: [...found.keys()] };
};

const readFeed = async ({ id, feed }, since) => {
  const response = await fetch(feed, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  const xml = await response.text();
  const entries = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) ?? [];
  if (!entries.length) throw new Error('no entries in the feed');
  const pick = (entry, tag) => entry.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1] ?? '';
  const seen = seenOf(id);
  const all = entries.map((entry) => {
    const date = new Date(pick(entry, 'pubDate') || pick(entry, 'updated') || pick(entry, 'published')).toISOString();
    const text = `${oneLine(pick(entry, 'title'))}  ${pick(entry, 'link').trim() || (entry.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? '')}`;
    return { date, text, key: `${date.slice(0, 10)} ${text}` };
  });
  // Some feeds give only the day, so an entry of the day of the mark counts as new.
  const items = all.filter(({ date, key }) => (seen ? !seen.has(key) : date.slice(0, 10) >= since.slice(0, 10)));
  return { items, isCut: items.length === all.length, keys: all.map(({ key }) => key) };
};

const read = (source) => {
  if (source.feed) return readFeed(source, sinceOf(source.id));
  return source.watch === 'commits' ? readCommits(source, sinceOf(source.id)) : readReleases(source, sinceOf(source.id));
};

const scan = async () => {
  const startedAt = new Date().toISOString();
  const results = await Promise.allSettled(sources.map(read));
  const done = [];
  const seen = {};
  results.forEach((result, index) => {
    const { id, repo, feed, usedIn = [] } = sources[index];
    if (result.status === 'rejected') {
      console.log(`\n## ${id}: NOT READ, its mark stays (${oneLine(result.reason.stderr || result.reason.message)})`);
      return;
    }
    done.push(id);
    const { items, isCut, keys } = result.value;
    if (keys) seen[id] = keys;
    if (!items.length) return;
    const main = items.filter(({ isMinor }) => !isMinor);
    console.log(`\n## ${id} (${repo ?? feed}) since ${sinceOf(id).slice(0, 10)}: ${items.length}${isCut ? '+, THE LIST IS CUT, older changes are not here' : ''}${usedIn.length ? `; used in ${usedIn.join(', ')}` : ''}`);
    for (const { date, text } of main.slice(0, SHOWN)) console.log(`- ${date.slice(0, 10)} ${text}`);
    if (main.length > SHOWN) console.log(`- … ${main.length - SHOWN} more not shown: notes ${id}`);
    if (main.length < items.length) console.log(`- test versions: ${items.length - main.length}, the newest is ${items.find(({ isMinor }) => isMinor).text}`);
  });
  const quiet = sources.filter(({ id }, index) => done.includes(id) && !results[index].value.items.length).map(({ id }) => id);
  if (quiet.length) console.log(`\nNo changes: ${quiet.join(', ')}`);
  state.scan = { startedAt, ids: done, seen };
  save();
};

const notes = async (id, tag) => {
  const source = sources.find((item) => item.id === id);
  if (!source) stop(`no source with the id ${id}`);
  if (source.feed || source.watch === 'commits') {
    const { items } = await read(source);
    console.log(items.map(({ date, text }) => `- ${date.slice(0, 10)} ${text}`).join('\n') || 'No changes');
    if (source.repo) console.log(`One commit: gh api repos/${source.repo}/commits/<sha>`);
    return;
  }
  const { items } = tag ? { items: [await api(`repos/${source.repo}/releases/tags/${encodeURIComponent(tag)}`)].map((item) => ({ date: item.published_at, text: item.tag_name, body: item.body ?? '' })) } : await readReleases(source, sinceOf(id));
  const text = items.filter(({ isMinor }) => !isMinor).map((item) => `### ${item.text} ${item.date.slice(0, 10)}\n${item.body.trim()}`).join('\n\n');
  console.log(text.slice(0, NOTES_LENGTH * (tag ? 2 : 1)));
  if (text.length > NOTES_LENGTH * (tag ? 2 : 1)) console.log(`\n[CUT: ${text.length} characters in all; read the rest by --tag]`);
};

const mark = () => {
  if (!state.scan) stop('scan first');
  for (const id of state.scan.ids) state.marks[id] = state.scan.startedAt;
  state.seen = { ...state.seen, ...state.scan.seen };
  console.log(`marked ${state.scan.ids.length} of ${sources.length} sources at ${state.scan.startedAt}`);
  state.scan = null;
  save();
};

const [command, id, ...rest] = process.argv.slice(2);
try {
  if (command === 'scan') await scan();
  else if (command === 'notes') await notes(id, rest[rest.indexOf('--tag') + 1] && rest.includes('--tag') ? rest[rest.indexOf('--tag') + 1] : undefined);
  else if (command === 'mark') mark();
  else stop('usage: scan | notes <id> [--tag <tag>] | mark');
} catch (error) {
  stop(oneLine(error.stderr || error.message));
}
