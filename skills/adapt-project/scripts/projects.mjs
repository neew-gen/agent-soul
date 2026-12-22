#!/usr/bin/env node
/**
 * Registry of the projects connected to ~/.agents and a cheap check of what changed since the last sync.
 *
 *   status [--all]                  what changed in this project (or in all active ones)
 *   register --mode solo|shared     add or update this project
 *            [--packs a,b] [--watch path,path] [--status active|hold|off]
 *            --watch adds paths to the default ones
 *   copy <source> <target>          remember that <target> (file or folder) is an adapted copy of ~/.agents/<source>
 *   stamp                           accept the current state as synced
 *
 * Every worktree keeps its own snapshot, because parallel branches may have different rules. A new worktree is
 * compared with the main checkout until its first stamp.
 *
 * Run from the project. The registry is local only: ~/.agents/projects.local.json (override: AGENTS_REGISTRY).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

const AGENTS_DIR = join(homedir(), '.agents');
const REGISTRY = process.env.AGENTS_REGISTRY ?? join(AGENTS_DIR, 'projects.local.json');
const MODES = ['solo', 'shared'];
const STATUSES = ['active', 'hold', 'off'];
const DEFAULT_WATCH = [
  ':(glob)**/README.md',
  ':(glob)**/AGENTS.md',
  ':(glob)**/CLAUDE.md',
  ':(glob)**/CONTRIBUTING.md',
  ':(glob)**/CODE-STYLE.md',
  ':(glob)**/package.json',
  ':(glob)**/eslint.config.*',
  ':(glob)**/.eslintrc*',
  ':(glob)**/.prettierrc*',
  ':(glob)**/tsconfig*.json',
  '.editorconfig',
  '.agents/rules',
  '.agents/skills',
  '.claude/rules',
  '.claude/skills',
  '.cursor/rules',
  '.github/workflows',
  '.specify/memory',
];

const git = (cwd, ...args) =>
  execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

const fail = (message) => {
  console.error(`projects: ${message}`);
  process.exit(1);
};

const load = () => (existsSync(REGISTRY) ? JSON.parse(readFileSync(REGISTRY, 'utf8')) : { projects: [] });
const save = (registry) => writeFileSync(REGISTRY, `${JSON.stringify(registry, null, 2)}\n`);

const digest = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);

const hashFile = (path) => {
  if (!existsSync(path)) return null;
  if (!statSync(path).isDirectory()) return digest(readFileSync(path));
  const names = readdirSync(path).filter((name) => name !== '.DS_Store').sort();
  return digest(names.map((name) => `${name}:${hashFile(join(path, name))}`).join('\n'));
};

const readOption = (name) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
};
const readList = (name) => readOption(name)?.split(',').filter(Boolean);

/** A linked worktree belongs to the same project as its main checkout. */
const locate = () => {
  try {
    const root = git(process.cwd(), 'rev-parse', '--show-toplevel');
    const commonDir = resolve(process.cwd(), git(process.cwd(), 'rev-parse', '--git-common-dir'));
    return { root, path: dirname(realpathSync(commonDir)) };
  } catch {
    return fail('not a git repository');
  }
};

const headOf = (root) => {
  try {
    return git(root, 'rev-parse', 'HEAD');
  } catch {
    return null;
  }
};

const fingerprint = (root, watch) => {
  const files = git(root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...watch)
    .split('\0')
    .filter((file) => file && existsSync(join(root, file)));
  return Object.fromEntries([...new Set(files)].sort().map((file) => [file, hashFile(join(root, file))]));
};

const hashCopy = (root, { source, target }) => ({
  sourceHash: hashFile(join(AGENTS_DIR, source)),
  targetHash: hashFile(join(root, target)),
});

const stamp = (project, root) => {
  project.synced[root] = {
    date: new Date().toISOString().slice(0, 10),
    commit: headOf(root),
    files: fingerprint(root, project.watch),
    copies: Object.fromEntries(project.copies.map((copy) => [copy.target, hashCopy(root, copy)])),
  };
};

const snapshotOf = (project, root) => project.synced[root] ?? project.synced[project.path] ?? Object.values(project.synced)[0];

const diffFiles = (before, after) => [
  ...Object.keys(after)
    .filter((file) => before[file] !== after[file])
    .map((file) => `${file in before ? 'changed' : 'added'} ${file}`),
  ...Object.keys(before)
    .filter((file) => !(file in after))
    .map((file) => `removed ${file}`),
];

const uncommittedFiles = (root) => {
  const changed = git(root, 'ls-files', '-z', '--modified', '--deleted', '--others', '--exclude-standard');
  const staged = git(root, 'diff', '--cached', '--name-only', '-z');
  return new Set(`${changed}\0${staged}`.split('\0').filter(Boolean));
};

const report = (project, root) => {
  const synced = snapshotOf(project, root);
  const isChanged = (copy, key) => hashCopy(root, copy)[key] !== synced.copies[copy.target]?.[key];
  const isCopy = (file) => project.copies.some(({ target }) => file === target || file.startsWith(`${target}/`));
  const uncommitted = uncommittedFiles(root);
  const rules = diffFiles(synced.files, fingerprint(root, project.watch))
    .map((line) => ({ line, file: line.slice(line.indexOf(' ') + 1) }))
    .filter(({ file }) => !isCopy(file))
    .map(({ line, file }) => (uncommitted.has(file) ? `${line} (uncommitted)` : line));
  const outdated = project.copies.filter((copy) => isChanged(copy, 'sourceHash'));
  const improved = project.copies.filter((copy) => isChanged(copy, 'targetHash'));

  const lines = [
    ...rules.map((line) => `  project ${line}`),
    ...outdated.map(({ source, target }) => `  mine is newer: ~/.agents/${source} -> ${target}`),
    ...improved.map(({ source, target }) => `  changed in project: ${target} (source ~/.agents/${source})`),
  ];
  const checkout = root === project.path ? '' : ` / ${basename(root)}`;
  const title = `${project.name}${checkout} [${project.mode}, ${project.status}]`;
  if (lines.length === 0) return console.log(`${title}: up to date since ${synced.date}`);
  const since = synced.commit?.slice(0, 9) ?? 'no commit';
  console.log(`${title}: changed since ${synced.date} (${since})\n${lines.join('\n')}`);
};

const requireProject = (registry, path) =>
  registry.projects.find((project) => project.path === path) ?? fail('not connected; run the adapt-project skill');

const commands = {
  status: () => {
    const registry = load();
    if (!process.argv.includes('--all')) {
      const { root, path } = locate();
      return report(requireProject(registry, path), root);
    }
    for (const project of registry.projects) {
      if (project.status !== 'active') console.log(`${project.name} [${project.status}]: skipped`);
      else if (!existsSync(project.path)) console.log(`${project.name}: folder is missing`);
      else Object.keys(project.synced).filter((root) => existsSync(root)).forEach((root) => report(project, root));
    }
  },

  register: () => {
    const registry = load();
    const { root, path } = locate();
    const known = registry.projects.find((project) => project.path === path);
    const project = known ?? { name: basename(path), path, mode: 'solo', status: 'active', packs: [], watch: DEFAULT_WATCH, copies: [], synced: {} };
    project.mode = readOption('mode') ?? project.mode;
    project.status = readOption('status') ?? project.status;
    project.packs = readList('packs') ?? project.packs;
    project.watch = [...new Set([...project.watch, ...(readList('watch') ?? [])])];
    if (!MODES.includes(project.mode)) fail(`mode must be one of ${MODES.join(' | ')}`);
    if (!STATUSES.includes(project.status)) fail(`status must be one of ${STATUSES.join(' | ')}`);
    if (!known) {
      stamp(project, root);
      registry.projects.push(project);
    } else {
      for (const [checkout, synced] of Object.entries(project.synced)) {
        if (existsSync(checkout)) synced.files = { ...fingerprint(checkout, readList('watch') ?? ['.git']), ...synced.files };
      }
    }
    save(registry);
    console.log(`${project.name} [${project.mode}, ${project.status}]: ${known ? 'updated' : 'registered'}`);
  },

  copy: () => {
    const [source, target] = process.argv.slice(3).map((path) => path.replace(/\/$/, ''));
    const { root, path } = locate();
    if (!source || !target) fail('usage: copy <source in ~/.agents> <target in the project>');
    if (!existsSync(join(AGENTS_DIR, source))) fail(`no ~/.agents/${source}`);
    if (!existsSync(join(root, target))) fail(`no ${target} in the project`);
    const registry = load();
    const project = requireProject(registry, path);
    const copy = { source, target };
    project.copies = [...project.copies.filter((known) => known.target !== target), copy];
    if (!project.synced[root]) stamp(project, root);
    project.synced[root].copies[target] = hashCopy(root, copy);
    save(registry);
    console.log(`${project.name}: ${target} <- ~/.agents/${source}`);
  },

  stamp: () => {
    const registry = load();
    const { root, path } = locate();
    const project = requireProject(registry, path);
    stamp(project, root);
    save(registry);
    console.log(`${project.name}: synced`);
  },
};

const command = commands[process.argv[2]];
if (!command) fail(`usage: projects.mjs ${Object.keys(commands).join(' | ')}`);
command();
