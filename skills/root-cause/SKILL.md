---
name: root-cause
description: >-
  Find the real cause of a bug before changing code: get one command that fails on this exact bug, shrink it, test
  hypotheses one at a time, fix the cause and keep a test. Use when something is broken, fails or hangs, when
  a test is flaky, when a previous fix did not help, and for почини баг, не работает, падает, найди причину,
  почему так происходит, опять сломалось, нестабильный тест, debug, root cause, /root-cause.
  Not for slowness (performance-check), a typo or an error whose message already names the exact line and cause.
---

# Root cause

**The cause is not proven → do not touch the code.** A guess hides the symptom and adds a new bug.
Commands, logs and ports come from the adapter and the project docs.

## 1. A command that fails

You need one command that goes red on exactly this bug and no other. You have run it and seen the user's
symptom. It is fast and always gives the same answer.

How to get it, from simple to complex: a test → an API request → a console run → a browser script → replaying a
saved request or data → a small separate example → random inputs. It worked before → `git bisect` or
compare two versions.

- First read the whole error with the stack and look at the latest changes: `git log`, `git diff`, dependencies, settings.
- The bug comes and goes → raise its frequency: a loop of a hundred runs, load, a narrower time window. Half the runs failing is good enough.
- Cannot get it → say what you tried and ask for what is missing: a log, a screen recording, read access, exact steps.
  Do not pass a guess off as the cause.

## 2. Narrow down

Remove inputs, steps, data and settings one by one while the bug stays. What cannot be removed is where to look.
Data goes through several parts (page → API → database) → look at the value at each border and find the first one
where it is wrong. Fix it where it went bad, not where it crashed.
Similar code works → write down the differences, even small ones.

## 3. Hypotheses

Write two to five, the most likely first. Each has a prediction: "if the cause is X, then on Y I will see Z".
No prediction → not a hypothesis. Show the list to the user in a line or two and go on without waiting.

Test one at a time and change one thing at a time. A debugger or one precise log beats ten logs in a row.
Mark temporary logs with one tag, such as `[TMP-cart]`, without passwords, tokens and personal data.
Slow → the `performance-check` skill: measure first, then fix.

## 4. Fix

1. A test for this bug where it is really visible. Run it: it must fail for the same reason.
   There is no proper place for a test → that is a finding, mention it.
2. One fix of the cause. No refactoring on the way. Two causes → fix them in turn, each with its test.
   Found another bug that does not give this symptom → do not fix it, mention it.
3. The test is green, the command from step 1 is green, the user's original path is walked in full.
4. The same bug nearby? Search the code for the same technique.

**The fix did not help → restore the code** and go to step 3 with what you learned. Three failed fixes in a row → stop: most likely
the design itself is wrong. Tell the user what you found and discuss it.

## 5. Clean up

Search for the tag and delete all temporary logs and examples. Then `quality-gate`.
Three lines in the report: the cause, what proves it, which test catches it now. The cause was not found → say so.
