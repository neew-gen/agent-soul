---
name: create-pr
description: >-
  Create or manage GitHub pull requests with gh. Use when the user asks for a PR,
  pull request, gh pr create, or gives a GitHub PR URL to inspect.
---

# Create a pull request

Everything on GitHub goes through `gh`. A PR publishes the work: only on the user's explicit request.

1. **Look at the whole branch**, not at the last commit: `git log` and `git diff` from the common point with the base, `git status`.
   Uncommitted changes left → ask whether they belong here.
2. **Check**: `quality-gate` passed; `node ~/.agents/skills/security-check/scripts/security-check.mjs secrets --base origin/<default>`.
   A real key → stop before the push and tell the user.
3. On the main branch → a new branch first. `git push -u origin HEAD`.
4. **`gh pr create`.** The project's template and language win. Otherwise: the title says what changes for the user; the body says
   why, what changed in one to three points, how it was checked and what was not.
5. Give the link. Do not merge and do not turn on auto-merge without a request.

Asked to look at a PR by its link → `gh pr view`, `gh pr diff`, `gh pr checks`.
