---
description: "Marks of what is already checked: code review, test runs, security, speed, manual test, design, SEO. Read before any such check of a project or branch and before saying it is checked."
apply: on-demand
---

# Check only what changed

Every check leaves a mark in the project's git, so the next one of the same kind reads only the changes.
Script: `~/.agents/scripts/coverage.sh`, from the root of the checked repository. Local, nothing is pushed.

| Kind | Who checks |
|------|------------|
| `code` | `branch-review` |
| `tests` | a run of the project's tests: `full` – all of them, `delta` – those the changes reach, found – failed tests |
| `security` | `security-check`, the full check |
| `speed` | `performance-check` |
| `browser` | `browser-qa` |
| `design` | `impeccable`, `unslop`, accessibility, screens |
| `seo` | `nuxtjs-seo` and the project's SEO rules |

1. **Before.** `coverage.sh status`, then `coverage.sh <kind> current`: keep the sha, this is the state you check.
   - No mark → check everything the user asked for.
   - There is one → `coverage.sh <kind> delta`, and check the changes with everything they reach: a shared component, style, config or
     package → all places that use it. Nothing changed → say "already checked, mark <id>" and stop.
   - The user asks to check everything again → do it, the mark does not forbid it.
2. **After**, the note through stdin: what was checked, the result, what was not checked, numbers if you measured.

   ```bash
   ~/.agents/scripts/coverage.sh security mark delta <sha> <found> <fixed> <<'NOTE'
   ...
   NOTE
   ```

   `full` – the whole project or branch, `delta` – everything since the last mark, a short name (`payments`) – a part; a part does not count as
   "everything checked". `found` and `fixed` are honest numbers of real findings: the usefulness of the skill is judged by them.
3. Fixes of the findings are new changes: check them and leave a `delta`.

**A mark does not cover what changes without the code**: new holes in packages (`security-check` `deps` runs every time, it is fast), field speed data,
outside services, server settings. Never mark what was not really checked.
