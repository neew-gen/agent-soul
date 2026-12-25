---
name: sdd
description: >-
  Lightweight Spec-Driven Development that needs nothing installed in the repository: spec → plan → tasks →
  implement → quality-gate, with built-in templates and principles. Use for a new feature, section or behaviour,
  and for сделай спеку, напиши спеку, спланируй фичу, SDD, spec, /sdd. Not for typos, copy edits and small fixes.
  Not for repositories that have their own speckit-* skills — use those there.
---

# SDD

Spec before code. Nothing is installed in the repository: templates and principles lie next to this file.

## Before you start

1. The project has its own `speckit-*` skills → work by them, do not use this skill.
2. Read the adapter, the file named in `~/.agents/AGENTS.md`, in the project root.
   No adapter → take paths and commands from the project's docs and configs.
3. Sources, the first one found wins:

| What | Where to look |
|------|---------------|
| Principles | path from the adapter → project docs → [principles.md](principles.md) |
| Templates | path from the adapter → [templates/](templates/) |
| Visual canon | path from the adapter → project docs → neighbouring screens of the project. A new product has none → `~/.agents/packs/README.md`, "useful for a new product" |
| System description | path from the adapter → `<specs folder>/system/`, if it exists |
| Specs folder | path from the adapter → where the project already keeps specs → `specs/` in the project root |

The project's principles add to `principles.md` and win in a conflict.

## Where specs live

`<specs folder>/###-feature-name/{spec,plan,tasks}.md`, the number is the next one in order.

Before the first write check: `git check-ignore -q <specs folder>/x`.
- The adapter says specs are in git (shared project) → write, hide nothing.
- Ignored → write.
- Not ignored, but git already tracks specs there → that is how the project does it, write next to them.
- Otherwise → add the folder to `.git/info/exclude` with a leading slash (`/specs/`), so that nested `specs` with tests are not hidden. Do not change the project's `.gitignore`.
  `git rev-parse --git-path info/exclude` gives the path to the file (a worktree shares it with the main copy).

The spec is written, headings included, in the user's language if it is hidden from git, and in the project's language if git tracks it.

Never copy project specs to `~/.agents`: that repository leaves this machine.

## System description

A feature spec says what changes; `system/<area>.md` says how everything works now, after all features.
It is on if the adapter gives the path or the folder already exists. It is not, and a new spec changes behaviour from older specs →
propose starting it once. Describe only the area of the current feature, from the code, not the whole system at once.
Template: `templates/system-template.md`, no function or library names.

## Steps

1. **Spec**: only what and why: user stories (P1/P2/P3), Given/When/Then, FR-### and SC-###. No stack and no file paths;
   an external contract (endpoint address, response format) may be named.
   There is a system description → read your area first and name in the spec which behaviour changes or disappears.
2. **Questions**: a large or vague feature → [interview.md](interview.md) before the plan. Otherwise mark what is unclear `[NEEDS CLARIFICATION]` and ask before code, five questions at most,
   each with your suggested answer. Only a spec was requested → stop here.
3. **Plan**: how: check against the principles, decisions and what was rejected, files, tests. Behaviour changes in many places → one shared
   point, a table of these places and a test that none is forgotten.
   A large refactoring → the first task pins the current behaviour with tests, only then the structure changes.
4. **Tasks**: `T001`, `[USn]` marks, exact paths. Every story can be checked on its own.
5. **Cross-check**: every FR is covered by at least one task, there are no extra tasks. Fix a mismatch before code.
6. **Implement**: strictly by the tasks, mark `[x]` as you go. A new requirement → change the spec first.
   The user accepted behaviour that differs from the spec → put it into the spec at once.
7. **Check against the code**: for every FR find the code and the test. A tick in tasks is not proof.
8. **Quality gate**: the `quality-gate` skill, then show the user.
9. **System description**, if it is on: the user accepted the feature → add the new behaviour, replace what changed, delete
   what is gone. Write what the code does, not what the spec promised.

## When it is needed

The full order is for a new section, behaviour or contract.
A copy edit, a small fix, replacing a placeholder: no spec, but `quality-gate` is mandatory.
In doubt → suggest a spec in one sentence; create a new spec folder with the user's consent.
A request to "write a spec" is already consent.
