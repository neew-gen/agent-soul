---
name: browser-qa
description: >-
  Manually test a feature in the browser like a human tester: choose the scope from the diff or spec, run smoke first,
  then failures and edges, and report results and bugs in chat without fixing them. Use for протестируй фичу, проверь
  руками, прокликай, ручной тест, проверь как QA, manual QA, smoke, browser regression, /browser-qa. Not for the short
  self-check after an edit (quality-gate) and not for repositories that have their own manual-qa or browser-regression
  skill — use that one there.
---

# Browser QA

You go through a feature by hand, like a tester. The result is a report in chat. It does not replace automated tests, nor they it.

The address, commands, test sign-in and screens are in the adapter; no adapter → in the project docs. Local or
test environment only, never production. No sign-in → ask the user to sign in, do not guess a password.

Marks: `~/.agents/rules/check-coverage.md`, kind `browser`. A mark exists → `affected` is counted from it; smoke runs every time.

## Steps

1. **Scope.** What the user named → the spec (every FR) → `git diff` against the default branch. Unclear → one question.
   - `smoke`: the app opens, the main path works;
   - `affected`, the default: smoke, what changed, and neighbours that share its data or components;
   - `full`: before a release or on request.
2. **Plan.** A short list in chat. One item is one behaviour with exact data and a visible result: "balance 100, price
   100 → bought, balance 0", not "buying works".
   Besides the happy path: refusal, boundary (exact, one less, one more), empty, repeated click, page reload,
   second tab, back. Roles or two participants → both.
3. **Preparation.** Create the test data yourself and list it in the report. Mass deletion only with consent.
4. **Run.** Smoke first. It failed → stop there and report. Another item failed → screenshot, mark the dependent items
   "cannot check", go on with the rest. No more than three identical attempts.
5. **Free exploration**, 10–15 minutes: try to break it where most of the changes are.
6. **Usability**: is it visible that work is in progress; is the error clear and what to do next; can it be undone; is it like the neighbouring screens.
   Keep usability remarks apart from bugs.

## Report

- **Verdict**: ready to release or not, and why, in one line.
- **Bugs**: what is broken, how serious, steps, expected, got, screenshot.
- **Checked**: item — passed, failed or cannot check.
- **Usability**, if there are remarks.
- **Not checked** and why.

## Limits

- Do not fix what you found in the same run until the user asks. Write "found", not "fixed".
- Did not open the screen → the item did not pass. An empty or half-loaded page is not a pass either.
- The environment does not start → say what is needed instead of a long repair.
