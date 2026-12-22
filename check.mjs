#!/usr/bin/env node
/**
 * Checks this personal set before a commit: dead links, secrets, private names, broken or stale rules.
 *
 *   node ~/.agents/check.mjs
 *
 * The private part, `private.local/`, is checked too, but only the public part must not mention private names, project names,
 * paths of this machine and private files.
 *
 * Names that must never get into the repository (work projects, clients) live one per line in
 * `private-names.local.txt`, which git ignores. Third-party skills in `packs/<pack>/skills` are checked for secrets only.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPrivateItems } from './link-private.mjs';
import { findSecret } from './skills/security-check/scripts/security-check.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const NAMES_FILE = 'private-names.local.txt';
const THIRD_PARTY = /^packs\/[^/]+\/skills\//;
const PRIVATE = 'private.local/';
/** The agent creates these files itself, so a fresh copy does not have them. */
const CREATED_LATER = /^(?:rule-log\.md|(?:radar|usage)(?:\/|$))/;

const problems = [];
const report = (file, line, text) => problems.push(`${file}${line ? `:${line}` : ''}  ${text}`);
const readLines = (path) => (existsSync(path) ? readFileSync(path, 'utf8').split('\n').map((line) => line.trim()).filter(Boolean) : []);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toMatcher = (names) => (names.length ? new RegExp(names.map((name) => name.split(/[-.\s_]+/).map(escapeRegExp).join('[-.\\s_]?')).join('|'), 'i') : null);

const listFiles = (folder) =>
  execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: join(ROOT, folder), encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && existsSync(join(ROOT, folder, file)));
const files = listFiles('');
const privateFiles = existsSync(join(ROOT, PRIVATE, '.git')) ? listFiles(PRIVATE) : [];
const privateItems = readPrivateItems();
const isPrivate = (path) => privateItems.some((item) => path === item || path.startsWith(`${item}/`));

const privateNames = toMatcher(readLines(join(ROOT, NAMES_FILE)));
const registryFile = join(ROOT, 'projects.local.json');
const registry = existsSync(registryFile) ? readFileSync(registryFile, 'utf8') : '';
// One-word folder names such as "portfolio" are ordinary words, so only compound names are searched for.
const projectNames = toMatcher([...new Set([...registry.matchAll(/PROJECTS\/([\w./-]+)/g)].flatMap(([, path]) => path.split('/')))].filter((name) => /[-.]/.test(name)));

/** `path` is relative to the set: links of a private file are read from the place where it is linked. */
const checkLinks = (path, line, reportLink, isPublic) => {
  const check = (target, link) => {
    if (isPublic && CREATED_LATER.test(target)) return;
    if (!existsSync(join(ROOT, target))) reportLink(`dead link ${link}`);
    else if (isPublic && isPrivate(target)) reportLink(`link to a private file ${link}`);
  };
  for (const [link] of line.matchAll(/~\/\.agents\/[\w./-]*\w/g)) {
    const isTemplate = /[<[*{]/.test(line[line.indexOf(link) + link.length + 1] ?? '');
    if (!isTemplate && !/\.local\b/.test(link)) check(link.slice('~/.agents/'.length), link);
  }
  // Relative links in a template point into the project that will receive it.
  if (path.includes('/templates/')) return;
  for (const [, link] of line.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)) {
    if (!/^[a-z]+:|[[<]/i.test(link)) check(relative(ROOT, resolve(ROOT, dirname(path), link)), link);
  }
};

const checkFile = (path, isPublic) => {
  const shown = isPublic ? path : `${PRIVATE}${path}`;
  const buffer = readFileSync(join(ROOT, shown));
  if (isPublic && (privateNames?.test(path) || projectNames?.test(path))) report(shown, 0, 'private name in the file name');
  if (buffer.includes(0)) return;
  const text = buffer.toString('utf8');
  const isOwnText = path.endsWith('.md') && !THIRD_PARTY.test(path);
  text.split('\n').forEach((line, index) => {
    const number = index + 1;
    if (findSecret(path, line)) report(shown, number, 'looks like a secret');
    if (privateNames?.test(line)) report(shown, number, 'private name');
    if (isPublic && projectNames?.test(line)) report(shown, number, 'project name');
    if (isPublic && line.includes(homedir())) report(shown, number, 'path of this machine');
    if (isOwnText) checkLinks(path, line, (problem) => report(shown, number, problem), isPublic);
  });
  if (/^packs\/[^/]+\/rules\/.+\.md$/.test(path) && !/^---\n[\s\S]*?description: [\s\S]*?\n---\n/.test(text)) report(shown, 0, 'no description in the frontmatter');
};

for (const file of files) checkFile(file, true);
for (const file of privateFiles) checkFile(file, false);
for (const item of privateItems) {
  if (!lstatSync(join(ROOT, item), { throwIfNoEntry: false })?.isSymbolicLink()) report(item, 0, 'private item is not linked: run node ~/.agents/link-private.mjs');
  if (files.includes(item) || files.some((file) => file.startsWith(`${item}/`))) report(item, 0, 'git of the public part sees a private item');
}

const packsReadme = readFileSync(join(ROOT, 'packs/README.md'), 'utf8');
for (const file of files.filter((path) => /^packs\/[^/]+\/rules\/.+\.md$/.test(path))) {
  if (!packsReadme.includes(basename(file, '.md'))) report(file, 0, 'missing from packs/README.md');
}

const bodyOf = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
const generatedDir = join(homedir(), '.claude/rules');
for (const file of readdirSync(join(ROOT, 'rules')).filter((name) => name.endsWith('.md'))) {
  const source = readFileSync(join(ROOT, 'rules', file), 'utf8');
  const isOnDemand = /^apply: on-demand$/m.test(source);
  const target = join(generatedDir, isOnDemand ? '_on-demand-index.md' : file);
  const expected = isOnDemand ? `rules/${file}` : bodyOf(source);
  if (!existsSync(target) || !readFileSync(target, 'utf8').includes(expected)) {
    report(`rules/${file}`, 0, 'not synced: run node ~/.agents/sync-agents.mjs --global');
  }
}

if (!privateNames && privateItems.length) report(NAMES_FILE, 0, 'is missing: private names cannot be checked');
else if (!privateNames) console.log(`Note: ${NAMES_FILE} is missing, private names are not checked.`);
console.log(problems.length ? problems.join('\n') : `OK: ${files.length} public and ${privateFiles.length} private files checked.`);
process.exitCode = problems.length ? 1 : 0;
