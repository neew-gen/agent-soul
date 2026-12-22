# Agent adapter — Gennadiy Tretyakov

| | |
|---|---|
| Developer | **Gennadiy Tretyakov** |
| Telegram | [@gena1337](https://t.me/gena1337) |
| Email | [gennadi.tretyakov@gmail.com](mailto:gennadi.tretyakov@gmail.com) |
| GitHub | [neew-gen](https://github.com/neew-gen) |

Questions about this file or about how I work with AI agents? Message me on Telegram or by email.
Planning to work on this project? Message me too: I will add my rules and workflow to the repository, so your agent can use them.

## What this file is

I keep my agent rules and skills in one personal set, `~/.agents`, and bring it to every project I work on.
This adapter is the only link between that set and this repository: it tells my agent which skills to use here
and what is specific to this project. Nothing else needs to be installed.

**Other contributors and their agents: ignore this file.** It relies on files that exist only on my machine
and sets no rules for the team. The project's own docs always take priority over it.

## Before the first task of a session

Run `node ~/.agents/skills/adapt-project/scripts/projects.mjs status`. "Up to date" → continue silently.
Changes → follow the sync steps of the `adapt-project` skill before starting the task.

## Project

**Stack**: [stack]

[Where the project's own rules live and that they win]

## Skills and rules

`sdd` (spec → plan → tasks → code) and `quality-gate` (self-check before "done") are always available.
Packs are not loaded by themselves: **read the listed file in full before the first matching edit**.

| When | Read |
|------|------|
| [files or situation] | `~/.agents/packs/[pack]/rules/[rule].md` |

## Commands

| Key | Value |
|-----|-------|
| dev | `[command]` — [address] |
| checks | `[command]` |
| unit | `[command]` |
| e2e | `[command]` |

[Hazards: what a command overwrites, needs running or needs in the environment]

## Paths

| Key | Value |
|-----|-------|
| principles | `[path]` or built into `sdd` |
| spec templates | `[path]` or built into `sdd` |
| visual canon | `[path]` |
| specs | `[path]` |
| system description | `[path]`; delete the row if not used |
| glossary, decisions | `[path]`; delete the row if not used |
| tests | `[path]` |

## Screens to check

[widths × languages × themes; delete the section if there is no UI]

## Differences from my defaults

- [what this project does differently and why]
