#!/usr/bin/env node
/**
 * Finds what a code review does not see: keys in git, vulnerable or suspicious packages, risky GitHub Actions.
 * Needs only git and Node. Run from the repository.
 *
 *   secrets                  uncommitted changes, new files included
 *   secrets --base <ref>     everything the branch adds, uncommitted changes included
 *   secrets --history        every commit of every local ref
 *   deps                     all packages of package-lock.json
 *   deps --base <ref>        only packages added or updated since <ref>
 *   actions                  .github/workflows
 *   env <file>               an env file with every doubtful value hidden, for ports, hosts and the stack name
 *
 * A found value is never printed. `deps` sends names and versions of public npm packages to registry.npmjs.org and
 * api.npmjs.org, nothing else.
 * Exit code: 0 — clean, 1 — something found, 2 — could not check.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const REGISTRY = 'https://registry.npmjs.org/';
const DOWNLOADS = 'https://api.npmjs.org/downloads/point/last-week/';
const DAY_MS = 24 * 60 * 60 * 1000;
/** Most malicious releases are noticed and removed within days. */
const FRESH_DAYS = 7;
const YOUNG_PACKAGE_DAYS = 90;
const FEW_DOWNLOADS = 1000;
/** Metadata is requested per package, so a large update is only checked against the advisories. */
const MAX_NEW_PACKAGES = 60;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const KEY_FORMATS = [
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
  ['AI service key', /\bsk-[A-Za-z0-9_-]{24,}/],
  ['AWS key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abeprs]-[A-Za-z0-9-]{20,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}/],
  ['Telegram bot token', /\b[0-9]{8,10}:AA[0-9A-Za-z_-]{32,}/],
  ['Payment key', /\b(?:live|test)_[A-Za-z0-9_-]{30,}|\b[sr]k_live_[A-Za-z0-9]{20,}/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----(?:\\n|\s*$|[A-Za-z0-9+/])/],
  ['password in a URL', /\b[a-z][a-z0-9+]*:\/\/[^\s:/@"'`$<{]+:(?!(?:password|pass|secret)@)[^\s:/@"'`$<{]{6,}@(?!localhost|127\.)/i],
];
const SECRET_NAME = /(?:pass(?:word|wd)?|secret|token|api_?key|private_?key|access_?key|secret_?key|encryption_?key|credentials?)$/i;
const ASSIGNMENT = /["']?\b([A-Za-z][\w-]*)["']?\s*[:=]\s*(["'`])([^"'`\s]{12,})\2/g;
const ENV_LINE = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*["']?([^"'\s#]{8,})/;
const PLACEHOLDER = /[<{$[]|\*{3}|x{4}|example|change|replace|your|dummy|placeholder|sample|fake|mock|\.\.\.|^https?:\/\/[^@]*$|^\//i;
const ENV_FILE = /(?:^|\/)\.env(?:\.[\w.-]+)?$/;
const ENV_TEMPLATE = /\.(?:example|sample|template|dist)$/;
const KEY_FILE = /\.(?:pem|p12|pfx|jks|keystore)$|(?:^|\/)id_(?:rsa|ed25519|ecdsa)$/;
const SKIPPED_FILE = /(?:^|\/)(?:package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$|\.(?:min\.js|map|svg)$/;

const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 1024 ** 3, stdio: ['ignore', 'pipe', 'pipe'] });
const stop = (message) => {
  console.error(`NOT CHECKED: ${message}`);
  process.exit(2);
};
const finish = (label, findings, note = '') => {
  console.log(findings.length ? `${label}: ${findings.length} found\n${findings.map((line) => `  ${line}`).join('\n')}` : `${label}: clean`);
  if (note) console.log(note);
  process.exitCode = findings.length ? 1 : 0;
};
const takeOption = (args, name) => {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  if (!args[index + 1]) stop(`${name} needs a value`);
  return args[index + 1];
};

/** Random strings mix cases and digits; words, paths and translation keys do not. */
const isRandom = (value) => /\d/.test(value) && /[a-z]/i.test(value) && new Set(value).size >= 9 && !/^[a-z]+(?:[-_./:][a-z0-9]+)+$/i.test(value);

/** Kind of the secret in the line and the value itself, only to tell equal ones apart. */
export const findSecret = (file, line) => {
  if (SKIPPED_FILE.test(file)) return undefined;
  for (const [kind, pattern] of KEY_FORMATS) {
    const match = line.match(pattern);
    if (match) return { kind, value: match[0] };
  }
  if (ENV_FILE.test(file) && !ENV_TEMPLATE.test(file)) {
    const [, name, value] = line.match(ENV_LINE) ?? [];
    return name && SECRET_NAME.test(name) && !PLACEHOLDER.test(value) ? { kind: name, value } : undefined;
  }
  for (const [, name, , value] of line.matchAll(ASSIGNMENT)) {
    if (SECRET_NAME.test(name) && !PLACEHOLDER.test(value) && isRandom(value)) return { kind: name, value };
  }
  return undefined;
};

/** Names whose value is shown only as "hidden", whatever it looks like. */
const PRIVATE_NAME = /pass|pwd|secret|token|key|cred|salt|dsn|private|auth|user|login|mail|phone|webhook|cert|session|jwt|code|_id$/i;
/** A plain word or a number may be a password, so it is shown only when the last word of the name says it is not. */
const OPEN_NAME = /(?:^|_)(?:ports?|host|hostname|ur[li]|origin|domain|env|mode|level|stack|project|name|region|locale|lang|language|tz|timezone|database|db|bucket|enabled|version)$/i;
const PLAIN_VALUE = /^(?:true|false|\d{1,5}|https?|[a-z][\w.-]{0,40}|https?:\/\/[\w.-]+(?::\d{1,5})?\/?|\/[\w./-]{0,60})$/i;

const showEnv = (path) => {
  if (!path || !existsSync(path)) stop(`no file ${path ?? ''}`);
  const real = realpathSync(path);
  if (basename(real) !== basename(path)) console.log(`# ${basename(path)} -> ${basename(real)}`);
  let closing = '';
  for (const line of readFileSync(real, 'utf8').split('\n')) {
    // The rest of a value written in several lines may look like a name.
    if (closing) {
      if (line.includes(closing)) closing = '';
      continue;
    }
    const [, name, raw] = line.match(/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=(.*)$/) ?? [];
    if (!name || raw.trim() === '=') continue;
    const [, quote] = raw.trim().match(/^(["'])(?!.*\1)/) ?? [];
    closing = quote ?? (raw.includes('-----BEGIN') && !raw.includes('-----END') ? '-----END' : '');
    const value = raw.replace(/\s+#.*$/, '').trim().replace(/^(["'])(.*)\1$/, '$2');
    const isShown = PLAIN_VALUE.test(value) && !PRIVATE_NAME.test(name) && (OPEN_NAME.test(name) || /^(?:true|false|https?:.*)$/i.test(value)) && (/^https?:/i.test(value) || value.length < 12 || !isRandom(value));
    if (!value) console.log(`${name}=`);
    else console.log(`${name}=${isShown ? value : '<hidden>'}`);
  }
};

const isKeyFile = (file) => KEY_FILE.test(file) || (ENV_FILE.test(file) && !ENV_TEMPLATE.test(file));

/** Reads a patch line by line and reports every added line. */
const createPatchReader = (onLine, onFile) => {
  let file = '';
  let number = 0;
  let isHeader = true;
  return (line) => {
    if (line.startsWith('diff --git ')) isHeader = true;
    else if (isHeader && line.startsWith('+++ ')) {
      file = line === '+++ /dev/null' ? '' : line.slice(6).replace(/\t$/, '');
      if (file) onFile(file);
    } else if (line.startsWith('@@ ')) {
      isHeader = false;
      number = Number(line.match(/\+(\d+)/)?.[1] ?? 0);
    } else if (!isHeader && line.startsWith('+')) {
      onLine(file, number, line.slice(1));
      number += 1;
    }
  };
};

const checkChanges = (base) => {
  const findings = [];
  const reportFile = (file) => isKeyFile(file) && findings.push(`${file}  this file must not be in git`);
  const reportLine = (file, number, line) => {
    const secret = findSecret(file, line);
    if (secret) findings.push(`${file}:${number}  ${secret.kind}`);
  };

  let from = EMPTY_TREE;
  try {
    from = git('rev-parse', '--verify', '--quiet', 'HEAD').trim();
  } catch {
    if (base) stop('the repository has no commits');
  }
  if (base) {
    try {
      from = git('merge-base', base, 'HEAD').trim();
    } catch {
      stop(`no common commit with ${base}`);
    }
  }
  const root = git('rev-parse', '--show-toplevel').trim();
  // A key that is staged and then removed from the working copy still gets into the commit.
  for (const extra of [[], ['--cached']]) {
    git('-C', root, 'diff', ...extra, '-U0', '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', from)
      .split('\n')
      .forEach(createPatchReader(reportLine, reportFile));
  }
  // A key added and removed inside the branch stays in its history.
  if (base) {
    git('log', '--remerge-diff', '-p', '-U0', '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', '--format=', `${from}..HEAD`)
      .split('\n')
      .forEach(createPatchReader(reportLine, reportFile));
  }
  const skipped = [];
  for (const file of git('-C', root, 'ls-files', '-o', '--exclude-standard', '-z').split('\0').filter(Boolean)) {
    reportFile(file);
    const path = join(root, file);
    if (!existsSync(path) || !statSync(path).isFile()) continue;
    if (statSync(path).size > MAX_FILE_BYTES) {
      skipped.push(file);
      continue;
    }
    const content = readFileSync(path);
    if (content.includes(0)) continue;
    content.toString('utf8').split('\n').forEach((line, index) => reportLine(file, index + 1, line));
  }
  finish('secrets', [...new Set(findings)], skipped.length ? `Not read, larger than 2 MB: ${skipped.join(', ')}` : '');
};

const checkHistory = async () => {
  const found = new Map();
  let commit = '';
  const add = (id, text) => {
    // The log goes from new to old, so the last write is the first appearance.
    const { count = 0 } = found.get(id) ?? {};
    found.set(id, { text, commit, count: count + 1 });
  };
  const read = createPatchReader(
    (file, _, line) => {
      const secret = findSecret(file, line);
      if (secret) add(createHash('sha256').update(`${file}\0${secret.kind}\0${secret.value}`).digest('hex'), `${file}  ${secret.kind}`);
    },
    (file) => isKeyFile(file) && add(file, `${file}  this file must not be in git`),
  );
  const log = spawn('git', ['-c', 'core.quotePath=false', 'log', '--all', '--remerge-diff', '-p', '-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', '--format=commit %h %as', '--', ':/', ':(top,exclude,glob)**/package-lock.json'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const exit = new Promise((resolve) => log.on('close', resolve));
  for await (const line of createInterface({ input: log.stdout, crlfDelay: Infinity })) {
    if (/^commit [0-9a-f]{7,40} \d{4}-\d\d-\d\d$/.test(line)) commit = line.slice(7);
    else read(line);
  }
  if ((await exit) !== 0) stop('git log failed');
  finish('secrets in history', [...found.values()].map(({ text, commit: first }) => `${text}  (first in ${first})`).sort());
};

const requestJson = async (url, body) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...(body ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } } : {}),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.json();
};

/** Public npm packages of a lock file. Workspaces, git and private registries stay out: their names are not public. */
const readPackages = (text) => {
  const { packages } = JSON.parse(text);
  if (!packages) stop('package-lock.json is older than version 2');
  const result = new Map();
  for (const [path, meta] of Object.entries(packages)) {
    if (!path.includes('node_modules/') || meta.link || !meta.version || !meta.resolved?.startsWith(REGISTRY)) continue;
    const name = meta.name ?? path.split('node_modules/').at(-1);
    const id = `${name}@${meta.version}`;
    const known = result.get(id);
    result.set(id, { name, version: meta.version, isDev: Boolean(meta.dev) && (known?.isDev ?? true), hasScript: Boolean(meta.hasInstallScript) });
  }
  return result;
};

const describeNewPackage = async ({ name, version, hasScript }, isNewName) => {
  const meta = await requestJson(`${REGISTRY}${name.replace('/', '%2f')}`);
  if (!meta?.time?.[version]) return [`${name}@${version}  no such version in npm any more: removed or invented`];
  const toDays = (date) => Math.floor((Date.now() - Date.parse(date)) / DAY_MS);
  const signs = [];
  if (toDays(meta.time[version]) < FRESH_DAYS) signs.push(`released ${toDays(meta.time[version])} days ago`);
  if (hasScript) signs.push('runs a script on install');
  if (isNewName) {
    if (toDays(meta.time.created) < YOUNG_PACKAGE_DAYS) signs.push(`the package itself is ${toDays(meta.time.created)} days old`);
    const downloads = (await requestJson(`${DOWNLOADS}${name}`))?.downloads ?? 0;
    if (downloads < FEW_DOWNLOADS) signs.push(`${downloads} downloads a week`);
  }
  return signs.length ? [`${name}@${version}  ${signs.join(', ')}`] : [];
};

const checkPackages = async (base) => {
  const root = git('rev-parse', '--show-toplevel').trim();
  const lock = join(root, 'package-lock.json');
  if (!existsSync(lock)) stop('no package-lock.json in the root');
  let packages = [...readPackages(readFileSync(lock, 'utf8')).values()];
  const findings = [];
  const notes = [];
  if (base) {
    let old;
    try {
      old = readPackages(git('show', `${git('merge-base', base, 'HEAD').trim()}:package-lock.json`));
    } catch {
      stop(`no package-lock.json in ${base}`);
    }
    const oldNames = new Set([...old.values()].map(({ name }) => name));
    packages = packages.filter(({ name, version }) => !old.has(`${name}@${version}`));
    if (packages.length > MAX_NEW_PACKAGES) notes.push(`${packages.length} packages changed: age, downloads and install scripts were NOT checked, only advisories`);
    else {
      const results = await Promise.all(packages.map((item) => describeNewPackage(item, !oldNames.has(item.name))));
      findings.push(...results.flat());
    }
  }
  if (!packages.length) return finish('packages', [], base ? 'No new or updated packages.' : 'No public npm packages.');

  const versions = {};
  for (const { name, version } of packages) (versions[name] ??= []).push(version);
  const advisories = Object.entries((await requestJson(`${REGISTRY}-/npm/v1/security/advisories/bulk`, versions)) ?? {});
  const counts = {};
  for (const [name, list] of advisories) {
    const isDev = packages.filter((item) => item.name === name).every((item) => item.isDev);
    for (const { severity } of list) counts[severity] = (counts[severity] ?? 0) + 1;
    const serious = list.filter(({ severity }) => severity === 'critical' || severity === 'high');
    if (!serious.length) continue;
    const worst = serious.find(({ severity }) => severity === 'critical') ?? serious[0];
    findings.push(`${name}@${versions[name].join(', ')}  ${worst.severity}${isDev ? ', dev only' : ''}: ${worst.title} (${worst.vulnerable_versions})${serious.length > 1 ? `, ${serious.length - 1} more` : ''}  ${worst.url}`);
  }
  notes.push(`Checked ${packages.length} package versions. Advisories: ${Object.entries(counts).map(([severity, count]) => `${severity} ${count}`).join(', ') || 'none'}.`);
  finish('packages', findings, notes.join('\n'));
};

const checkActions = () => {
  const folder = join(git('rev-parse', '--show-toplevel').trim(), '.github/workflows');
  const files = existsSync(folder) ? readdirSync(folder).filter((name) => /\.ya?ml$/.test(name)) : [];
  if (!files.length) return finish('actions', [], 'No workflows.');
  const findings = [];
  for (const file of files) {
    const lines = readFileSync(join(folder, file), 'utf8').split('\n');
    const report = (index, text) => findings.push(`${file}:${index + 1}  ${text}`);
    if (!lines.some((line) => /^permissions:/.test(line))) report(0, 'no top-level `permissions`: the token gets the default rights of the repository');
    let runIndent = -1;
    lines.forEach((line, index) => {
      if (/^\s*#/.test(line) || !line.trim()) return;
      const indent = line.search(/\S/);
      if (runIndent >= 0 && indent <= runIndent) runIndent = -1;
      if (/^\s*(?:- )?(?:run|script):/.test(line)) runIndent = line.search(/run|script/);
      const [, action, ref] = line.match(/\buses:\s*["']?([^\s"'@]+)@([^\s"'#]+)/) ?? [];
      if (action && !action.startsWith('./') && !/^[0-9a-f]{40}$/.test(ref)) {
        report(index, `${action}@${ref} is not pinned to a commit${/^(?:actions|github)\//.test(action) ? ' (official, low risk)' : ': its owner can change the code that sees your secrets'}`);
      }
      if (/permissions:\s*write-all/.test(line)) report(index, '`write-all`: the token can do everything');
      if (/\bpull_request_target\b/.test(line)) report(index, '`pull_request_target`: a stranger\'s pull request runs with secrets');
      if (runIndent >= 0 && /\$\{\{[^}]*github\.(?:event\.[\w.]*(?:title|body|message|name|ref|label|email)|head_ref)/.test(line)) report(index, 'text of a stranger is pasted into a command: pass it through `env`');
      if (runIndent >= 0 && /\$\{\{\s*secrets\./.test(line)) report(index, 'a secret is pasted into a command: pass it through `env`');
    });
  }
  finish('actions', findings);
};

const main = async () => {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'env') return showEnv(args[0]);
  const base = takeOption(args, '--base');
  try {
    git('rev-parse', '--git-dir');
  } catch {
    stop('not a git repository');
  }
  if (command === 'secrets') return args.includes('--history') ? checkHistory() : checkChanges(base);
  if (command === 'deps') return checkPackages(base);
  if (command === 'actions') return checkActions();
  return stop(`usage: ${basename(process.argv[1])} secrets [--base <ref> | --history] | deps [--base <ref>] | actions | env <file>`);
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => stop(error.message));
}
