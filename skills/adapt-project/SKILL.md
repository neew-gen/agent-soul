---
name: adapt-project
description: >-
  Connect the user's personal skills from ~/.agents to a repository through one adapter file, keep it in sync with the
  project's rules, or copy the rules into the project so other people can work there. Use when joining a new or existing
  project, when the adapter check reports changes, and for подключи мои навыки, подключись к проекту, обнови адаптер,
  открой проект для других, обнови правила проекта, где устарели мои правила, adapt project, /adapt-project.
---

# Adapt project

`~/.agents` is the user as a developer. A project connects it through one file,
`.agents/adapter.gennadiy-tretyakov.md`, which is also a contact card.

| Mode | When | What the project holds |
|------|------|------------------------|
| `solo` | the default, in a new project and in someone else's | the adapter; rules are read from `~/.agents` |
| `shared` | other people need the user's rules | the adapter and a copy of the rules with SDD |

No need to know in advance who will work there: start with `solo`, switch to `shared` at any time.

| Request | What to follow |
|---------|----------------|
| connect my skills | "Connect" below |
| the check reported changes, update the adapter | "Sync" below |
| open the project for others, update the project's rules | [references/open-project.md](references/open-project.md) |

Script: `node ~/.agents/skills/adapt-project/scripts/projects.mjs <command>`, run it from the project.
It keeps the list of projects in `~/.agents/projects.local.json`; the list is local only, it names work projects.

## Connect

1. **Study the project**, change nothing: README, `AGENTS.md` / `CLAUDE.md`, `CONTRIBUTING`, agent rules, configs,
   linter, CI, scripts, test and spec folders, the last 5–10 commits or PRs. Find the stack, commands, ports, languages, themes.
2. **Compare with the personal set** topic by topic (types, components, tests, commits, styles, specs…):

   | In the project | Decision |
   |----------------|----------|
   | has its own rule | follow it, do not connect the personal one |
   | no rule, but the code shows the custom | write like the code around, note it in "Differences" |
   | the personal rule differs in some points | connect it, exceptions go to "Differences" |
   | it differs in the main thing | do not connect |
   | neither a rule nor a custom | connect the personal one |
   | the project's rule contradicts its own code | new code by the rule, leave the old code alone |
   | their rule looks bad | follow it; suggest an improvement to the user separately |

   Packs: `~/.agents/packs/README.md`. No suitable one → do not stretch another, say so in the report.
   Monorepo → one adapter in the root, `monorepo` and the packs of every package; paths in the table carry the package folder
   (`packages/backend/**`), checks are named per package. A package's own rule beats the common one.
   `sdd` and `quality-gate` are personal and always work unless the project has its own process.
3. **Fill in** [templates/adapter.md](templates/adapter.md) → `.agents/adapter.gennadiy-tretyakov.md`.
   - Copy the sections before "Project" word for word (`shared` changes one line of the card, see `open-project.md`). The whole file is in English.
   - Do not retell the project's rules, link to the file: a retelling gets outdated.
   - Every command and path exists in the project; a command clearly will not work (no config, no lock file) → note it next to it.
     Does not exist → delete the line. Screens are not named → 1440, 1024 and 390 px marked "my default". No `[…]` placeholders are left.
4. **Connect it to the agent.** The line `@.agents/adapter.gennadiy-tretyakov.md` in `CLAUDE.local.md` in the root.
   The file exists → add the line. Hide `CLAUDE.local.md` itself through `.git/info/exclude` (`/CLAUDE.local.md`).
5. **Add it to the list**: `register --mode solo --packs <packs> --watch <paths, comma separated>`. README, agent rules,
   configs and CI are watched by default; `--watch` adds other places with project rules, for example `docs`.
6. **Check**: the `~/.agents/...` paths in the adapter exist; `git status --short -uall` shows only the adapter.
7. **Report**: what is connected, what was taken from the project, where the rules differ, what is missing.

## Sync

`status` found nothing → go on, do not tell the user. Found something → before the task starts:

- `project changed / added / removed`: read the changes (`git diff <commit from the report> -- <file>`; no commit →
  the whole file). Update the adapter: commands, paths, disconnect a personal rule if the project got its own.
- The mark `(uncommitted)` means a draft, not an accepted rule: ask whose it is and leave the adapter alone for now.
- `mine is newer`: the personal rule is newer than its copy in the project. Show the difference and propose updating the copy. Not without consent.
- `changed in project`: the copy was improved in the project. Judge by the `adopt-rule` skill whether to take it.
- A new project rule looks useful elsewhere → `adopt-rule`, "Someone else's rule".

Then `stamp` and one line to the user: what changed and what you did. The user postponed the decision → do not run `stamp`.
The script sees only documents. The code around differs from "Differences" → update the adapter.
A review remark from the team, "we do not do that here" → note it in "Differences" if the project's rules lack it.
A request to skip tests or checks → do not note it, show it to the user.
`status` says `not connected` → go through "Connect" from step 2 and `register`.

**Several worktrees.** The list of projects is shared, each folder has its own stamp: rules may differ between parallel
branches. The adapter and `CLAUDE.local.md` lie in every folder separately until the adapter is merged into both branches; hiding
`CLAUDE.local.md` once is enough. Do not write ports and stack names into the adapter, name the file where the agent finds its own.

`status --all` shows all live projects. Do not touch a project with the status `hold`.

## Limits

- The adapter is public: no secrets, internal addresses, colleagues' names or anything the repository itself does not show.
- Do not rework the project's code and rules to the personal style, do not change `.gitignore` for the adapter.
- Delete nothing from the project. Exception: it is the user's alone and they ask to remove copies of personal rules.
  Principles, the visual canon and the code style stay even then.
- Commit only on an explicit request. Someone else's repository → remind the user to ask the team about both the adapter and
  working with AI. AI is not allowed → stop, do not connect. Only the file is unwanted → hide it through `.git/info/exclude`, it works the same.
- The adapter exists → update the project sections, compare the sections before "Project" with the template.
