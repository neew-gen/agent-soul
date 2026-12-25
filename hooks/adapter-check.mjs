#!/usr/bin/env node
/**
 * Tells the agent that the current repository is not connected to ~/.agents.
 *
 * Claude Code runs it as a `SessionStart` hook. Silent for connected projects, for folders outside git and for ~/.agents itself.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const AGENTS_DIR = join(homedir(), '.agents');

const { cwd = process.cwd() } = JSON.parse(readFileSync(0, 'utf8') || '{}');
const isAgentsDir = `${cwd}/`.startsWith(`${AGENTS_DIR}/`);
const { stderr } = spawnSync('node', [join(AGENTS_DIR, 'skills/adapt-project/scripts/projects.mjs'), 'status'], { cwd, encoding: 'utf8' });

if (!isAgentsDir && stderr?.includes('not connected')) {
  const additionalContext = [
    'This repository is not connected to ~/.agents: it has no adapter in the list of projects.',
    'The user\'s own project → connect it by the `adapt-project` skill before the first task that changes files, and say so in one line.',
    'Someone else\'s or a work project → ask the user first. A question without changes to files → just answer it.',
  ].join('\n');
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }));
}
