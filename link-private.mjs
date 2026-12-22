#!/usr/bin/env node
/**
 * Connects the private part of the set. What must not be public lives in `private.local/`, a separate git repository with
 * the same layout. Every item gets a link at its usual place, so agents see one set, and git of the public part ignores the links.
 *
 *   node ~/.agents/link-private.mjs      after adding or removing a private item, and on a new machine
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PRIVATE = 'private.local';
const EXCLUDE = join(ROOT, '.git/info/exclude');
const START = '# private.local: links, written by link-private.mjs';
const END = '# private.local: end';

const list = (folder) => (existsSync(join(ROOT, folder)) ? readdirSync(join(ROOT, folder)).filter((name) => !name.startsWith('.')).map((name) => join(folder, name)) : []);
const statOf = (path) => lstatSync(join(ROOT, path), { throwIfNoEntry: false });

/** Paths of private items relative to the set, for example `rules/reply-language.md`. */
export const readPrivateItems = () => {
  const packs = list(join(PRIVATE, 'packs')).flatMap((pack) => ['rules', 'skills'].flatMap((kind) => list(join(pack, kind))));
  const single = ['rule-log.md', 'radar', 'usage'].map((name) => join(PRIVATE, name)).filter((path) => existsSync(join(ROOT, path)));
  return [...['rules', 'skills', 'hooks'].flatMap((folder) => list(join(PRIVATE, folder))), ...packs, ...single].map((path) => relative(PRIVATE, path));
};

const link = () => {
  const items = readPrivateItems();
  const occupied = items.filter((item) => statOf(item) && !statOf(item).isSymbolicLink());
  if (occupied.length) throw new Error(`the same item is both public and private, keep one: ${occupied.join(', ')}`);

  const packs = list('packs').flatMap((pack) => [join(pack, 'rules'), join(pack, 'skills')]);
  for (const path of ['.', 'rules', 'skills', 'hooks', ...packs].flatMap(list)) {
    if (statOf(path).isSymbolicLink() && readlinkSync(join(ROOT, path)).includes(`${PRIVATE}/`)) rmSync(join(ROOT, path));
  }
  for (const item of items) {
    mkdirSync(dirname(join(ROOT, item)), { recursive: true });
    symlinkSync(relative(dirname(item), join(PRIVATE, item)), join(ROOT, item));
  }

  const old = existsSync(EXCLUDE) ? readFileSync(EXCLUDE, 'utf8') : '';
  const rest = old.includes(START) ? old.slice(0, old.indexOf(START)) + old.slice(old.indexOf(END) + END.length + 1) : old;
  mkdirSync(dirname(EXCLUDE), { recursive: true });
  writeFileSync(EXCLUDE, `${rest}${[START, ...items.map((item) => `/${item}`), END].join('\n')}\n`);
  console.log(`link-private: ${items.length} private items linked`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) link();
