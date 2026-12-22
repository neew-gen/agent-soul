---
name: branch-review
description: >-
  Branch review vs the default branch: multi-pass (correctness, security, performance, fidelity, omissions, edges, failures,
  regressions, tests, architecture, weakened gates) with coverage snapshots, so checked code is not reviewed twice.
  Passes or chunks may run in subagents, in parallel. Use for ревью ветки, сравни с main, проверь дифф, найди уязвимости
  в ветке, branch review, /branch-review.
---

# Branch review

One report in the user's language. A review only finds: fixing, rerunning, committing, switching the branch or the chat model happens
on the user's request or if the project's process demands it. It does not replace a manual check in the browser.

## What counts as a finding

- A bug, a vulnerability with an attack path, a broken contract, an incomplete change, a violation of an **explicit** project rule.
- "I would do it differently", "odd logic", another design without a breakage → not a finding. Do not dispute intended behaviour.
- Asked to fix → close only the hole, with a minimal diff, no refactoring and no change of behaviour.
- "Not checked: …" is better than an invented finding.

**"Vulnerabilities" mode** (security, payments): the main axis is `trust-boundary`. The others only where they touch
security, money, rights or a repeated operation. Do not look at style and architecture.

## Project additions

Collect the project's rules first and read the diff with them:

1. The adapter (`.agents/adapter.gennadiy-tretyakov.md`), the code style, rules whose paths or description fit the diff.
2. The project's rule about reviews: `.agents/rules/branch-review.md` or what the adapter names. It exists → read it in full.
   It defines the parts of the project, rules per group, scripts and the report format, and beats this file.

## Coverage

What was checked is kept in git, not in the chat's memory. Script: [`scripts/review-snapshot.sh`](scripts/review-snapshot.sh),
call it by its full path in `~/.agents/skills/branch-review/scripts/` from the root of the reviewed repository.

- **Snapshot**: a commit of the working copy with uncommitted changes under `refs/branch-review/<id>`. Local, an ordinary push does not send it.
- **Note**: `$(review-snapshot.sh notes-dir)/<id>.md`: what was read, base, snapshot, verdict, findings, "not checked".
- **`<id>`**: `YYYYMMDD-HHMM-<scope>`. `-full` is the whole branch with uncommitted changes, `-delta` is everything after the last full one.
  Only these count as a checked base; any other scope (`uncommitted`, a part of the branch) is partial.

**Before the review:** `review-snapshot.sh list`. This branch has a snapshot → read only `review-snapshot.sh delta` and
`review-snapshot.sh diff -- <path>`, the rest is "already checked, review <id>". No snapshot → the whole branch.
The user named a narrower scope → review only it and save it as partial.
Take `review-snapshot.sh current` at once: this is the state you are reading.

**After the report:** `review-snapshot.sh save <id> <sha from current>` and the note. Fixes of findings are a new delta.
A branch in parts → each part has its own `<id>` and paths in the note.

## Steps

Request: `$ARGUMENTS`: base, uncommitted only, special instructions, "no subagents".

1. **Diff.** Base is `origin/<default>` after `git fetch origin <default>`, the point is the merge-base. Fetch failed →
   the local branch, with a note in the report. Uncommitted changes are part of the branch; asked for them alone → the base is `HEAD`.
   Start with `git log` and `git diff --stat <base> <sha from current>`: it shows new files too. Then read selectively. Empty → one sentence and the end.
2. **A large diff** (over ~60 files or ~3000 lines) → narrow the scope and say so, or go in parts: package, module.
   What was not read goes to "not checked".
3. **Intent.** The spec and tasks if there are any (path in the adapter), otherwise commits and the user's words.
4. **Pass by the axes** of [`review-passes.md`](review-passes.md): `correctness-in-diff` first, then `trust-boundary`,
   then the rest. The report always has a line about `trust-boundary`: which points of the
   [security checklist](security-checklist.md) were checked, or "does not concern the diff". Packages or
   `.github/workflows` changed → the `security-check` skill.
5. **Tests** are not run by the review. A finding may be reproduced on fake data outside the repository. This chat has a test result → a failure in what the diff touches is a
   `test-reality` finding, another one is `pre-existing`. None → "tests: not run".
6. **Verify the findings.** Reread each in the current file and name the scenario: input or state → wrong result.
   No scenario → lower it or drop it; there is no P0 or P1 without one. Join duplicates.
   P0 or P1 are left → "Rechecking P0 and P1" below.
7. **Report and snapshot.**

## Subagents

Each starts with an empty context and reads everything again, so:

- **A small diff** (up to ~15 files and ~1000 lines) → all axes yourself.
- Larger → up to **four** subagents in one message: a group of axes × a part of the diff. Not enough → join, do not split further.
  - `A logic and security`: correctness-in-diff, trust-boundary, failure-paths, edge-cases, performance
  - `B completeness`: requirement-fidelity, omissions, regression-surface, test-reality, hallucination-check
  - `C project rules`: architectural-fit, no-weakened-gates, violations of explicit rules
- You prepare the scripts and the list of rules once and put them into the brief. Each group gets only its own rules.
- Their output is candidates: step 6 is yours. Do not reread the whole diff.

```text
Repo: <absolute git root>
Base: <base sha>  Snapshot: <snapshot sha>
Scope: git diff <base> <snapshot> -- <paths>
Group: <A|B|C> — passes: <axes of this group>
Prepared (do not rerun): <output of project scripts, or "n/a">
Rules to read (only these): ~/.agents/skills/branch-review/review-passes.md + (group A) security-checklist.md next to it + <rule files for this group and these paths>
Reading: hunks via `git diff -U10 <base> <snapshot> -- <path>`; open a whole file only when the hunk is not enough. Do not reread the whole diff.
Return: at most ~30 lines, candidates only, one per line: severity | file:line | pass | defect | concrete failing scenario. Mark pre-existing bugs as pre-existing. No fixes, no edits, no commits.
```

## Rechecking P0 and P1

The one who found it is already convinced, so a subagent with a clean context tries to refute it.

- **One** for all P0 and P1 of this review, in one task, after step 6. On top of the four subagents above.
  No such findings → do not start it. P2 and Nit are not rechecked.
- Do not send again what an earlier review confirmed and nobody changed since.
- The same model as the chat. Another one only on the user's request.
- The task holds only the claim, the place and the scenario. Leave out your reasoning and confidence: they hint at the answer.
- Accept "refuted" only if it names the code that protects: open that place yourself. A function name is not protection.
- "Unclear" stays in the table marked "not confirmed". There is no second round.
- The user asked for "no subagents" → skip it and say so in the coverage.

```text
Repo: <absolute git root>  Snapshot: <snapshot sha>
Try to refute each claim below. Assume nothing about who made it.
Claims: <n | file:line | defect | failing scenario>
Read only the cited code, its direct callers and the guards on that path. Do not review anything else, do not run tests.
Return one line per claim: n | confirmed / refuted / unclear | file:line that proves it | reason, up to 25 words. No edits, no commits.
```

## Report

- The verdict in one or two sentences: `ship` / `fix-before-ship` / `hold`.
- A table, most serious first: **# | Severity | Location | Source | Finding | Scenario**. `Location` = `file:line`,
  `Source` = `agent:<pass>` or `subagent:<pass>`. Numbers do not change within this chat.
- `pre-existing` separately below the table, it does not affect the verdict.
- **Refuted:** a line per finding: what was claimed and which code protects. None → no line.
- **Coverage:** `<id>`, snapshot `<sha>`, N files checked; not checked: …; tests: …
- **Mode:** `single-chat` or `subagents` and which groups.
