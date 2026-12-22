# Open the project for others

Goal: a person clones the repository, opens their own agent and works by the same rules. Without `~/.agents` and without installing anything.

## The first time

1. **What to copy.** `sdd` and `quality-gate`, always. From the adapter's table, only the rules and skills that pass
   the question: "will someone who does not know this break the project?" No → keep it personal. Design audit skills are usually personal.
   Do not copy the reply language, reports, personal tools, `adapt-project`, `adopt-rule`.
2. **Where.**

   | Source in `~/.agents` | In the project |
   |-----------------------|----------------|
   | `packs/<pack>/rules/*.md` | `.claude/rules/` |
   | `skills/sdd/` | `.claude/skills/sdd/` |
   | `skills/quality-gate/` | `.claude/skills/quality-gate/` |
   | `packs/<pack>/skills/*` | `.claude/skills/`, third-party ones unchanged; source and license in `CLAUDE.md`, even if there is no license file |

   The project already has a rule on the topic → do not overwrite it, propose merging.
   The team does not use Claude Code → ask which tool they use and add its format.
3. **Write the project in.** The copies mention neither `~/.agents` nor the word "adapter": real commands, paths, screens and
   differences from the adapter take their place. In the copy of `sdd`, the principles and the visual canon are the project's files;
   do not copy `principles.md`: propose adding what the project's principles lack.
   Remove points that the project does not have or that contradict its docs.
   Check: `grep -rnE '~/\.agents|adapter'` over your copies is empty (third-party skills do not count).
4. The project's **`CLAUDE.md`**: what the project is, commands, ports, where the rules are, the workflow (`sdd` → `quality-gate`),
   a request to explain in the commit body why a rule was changed (allow a body for this in `commit-message`).
   Move anything personal about the user to the adapter, remove what is outdated ("there are no rules in the repository"). In `README.md`, one
   line on where to find the rules.
5. **Specs** of a shared project live in git so that everyone sees them. They are in `.gitignore` → propose removing the line.
   Before adding them for the first time, check old specs for anything personal.
6. **Adapter.** Remove from the table the rules, and from "Differences" the differences, that now live in the project; note in "Paths"
   that specs are in git. Replace the contact card line "Planning to work on this project?…" with
   "Working on this project? The rules and workflow are in `CLAUDE.md` and `.claude/`. Questions are welcome."
7. **Through a newcomer's eyes.** Every command, rule and path from `CLAUDE.md`, the rules and own skills exists in the repository.
8. **List.** `register --mode shared`, then `copy <source> <file or folder in the project>` and `stamp`. Until `stamp` the script
   shows new files as `project added`, this is normal.
9. **Show** the list of files and `git diff`. Commit only after consent.

The user's personal `sdd` and `quality-gate` win over the project's skills of the same name. So the user does not notice when a copy
drifts from its source: `status` is there to catch it.

## Update a copy

1. `status` → lines `mine is newer`.
2. For each pair, see what changed in the source (`git -C ~/.agents log -p -- <file>`) and carry over the meaning,
   keeping the project details that were written in. Do not overwrite the whole file.
3. Skip a project with the status `hold`. In the others work in a separate branch.
4. Show the diff. After consent, `stamp`.
