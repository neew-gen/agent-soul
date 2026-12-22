---
name: commit-safe
description: >-
  Create a git commit safely when the user explicitly asks to commit.
  Use for закоммить, commit, create commit, git commit — never commit unprompted.
---

# Safe git commit

Commit and push are two separate permissions. Each needs explicit words in the current message: "commit", "push". "Fix it", "go on"
or a permission given earlier does not count.

## Before the commit

1. Finish **all** edits of the task, notes included: nothing of yours stays uncommitted after a push.
2. Something about this work still waits for the user (a text to approve, an open decision) → ask in one line now, not after the commit.
3. `git status`, `git diff`, `git diff --staged`, `git log -5`: what goes in, new files too, and how messages are written here.
4. **Branch.** You are on `main` or `master` → do not commit. Offer a new branch in one line. Exception: the user said to commit there, or
   the repository's own rules do it that way.
5. **Keys.** `node ~/.agents/skills/security-check/scripts/security-check.mjs secrets`. Found → stop, name the file and the kind of key, never the
   value; an obvious false alarm → one line and go on. Exit code 2 → not checked, say so.

## What goes in

- "Commit" means the whole uncommitted diff in one commit. The user reviews it as one diff: do not sort files by who wrote them,
  do not split by topic, do not ask about the scope. Split only on the user's word.
- The user reviewed a part and the rest is in a stash → commit only that part. Leave the stash alone even if the build needs it, and mention it.
  A project with its own way of hiding files for review → follow its rules.

## The commit

- The message follows the project's rules, otherwise one line about why. Do not show it for approval: "commit" is the approval.
- A hook refused → fix the cause and make a new commit. Do not skip hooks.
- `--amend` only on request, for your own commit that is not pushed.
- No force push, hard reset, git config changes or empty commits without a direct request. Force push to the main branch → warn first.
- After it, `git status`: say what was committed and whether it was pushed.
