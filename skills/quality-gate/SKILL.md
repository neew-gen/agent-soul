---
name: quality-gate
description: >-
  Self-check before saying "done": remove leftovers, cover the changed behaviour with a test, run the project's
  checks, look at the result in a browser, report skipped steps. Use after any feature, fix or refactor, and for
  проверь себя, quality gate, готово ли, /quality-gate. Not for repositories that have their own
  feature-quality-gate skill — use that one there.
---

# Quality gate

The project has its own `feature-quality-gate` skill → work by it, not by this one.

Read the adapter, `.agents/adapter.gennadiy-tretyakov.md` in the project root (what it is: `~/.agents/AGENTS.md`): commands, tests, screens, exceptions.
No adapter → take the commands from `package.json`, CI and the project docs; do not invent them.
No dependencies → install them by the lock file, in someone else's repository ask first: packages run scripts on install.
No lock file or no tests in the project at all → say so, do not set them up yourself.

Do not write "done" or "fixed" until this is finished:

1. **Leftovers.** Delete unused exports, types, translation keys, styles; use only in a test does not count. Names say what
   the code does now, not what was planned at first. Do not clean other people's code outside the task.
   Moved or renamed something → update every place that uses it, the user's other projects too, and move the old data. No wrappers
   or aliases "for compatibility" when all the users of the old name are ours.
   Text on screen: what you and the user explained to each other in chat is not for the interface. Remove a hint about what is already visible.
2. **A test for the changed behaviour** in the same turn: a unit test for logic, e2e for the user's path.
   A new test is green → break the code it guards, make sure the test fails, restore the code.
   The test fakes the database or the API → before "fixed", go the real path once: a page or a request, a log without new errors.
3. **The project's checks** (`checks` in the adapter) are green in full. Someone else's or an unstable test failed:
   in the user's own project find the cause and fix it in the same task, in a company project show the output and ask.
4. **Browser**, if the interface changed: open the changed place, click through it, look at screenshots of the adapter's
   screens. None are named → 1440, 1024 and 390 px, all languages and themes. A green e2e does not mean it looks good.
   The app has sound → checks and tests run muted: the user must not hear them.
   Asked to check a whole feature like a tester → the `browser-qa` skill.
   - A complaint is closed when the path is repeated from the first click and no step gives an error.
   - Changed an action or a shared component → find every place that uses it and check them.
   - **Accessibility** of what changed: reachable and usable from the keyboard, focus is visible, Esc closes and focus returns, every
     button and field has a name, AA contrast, an error is not shown by color alone. The project has an axe check → run it.
   - Changed an animation → look at frames along the way. After a click the result is visible without a reload.
5. **Diff.** Reread `git status --short` and the whole `git diff`, new files too: no debugging, secrets, stray or generated files.
   Packages or `.github/workflows` changed → `security-check`, the table row for this case.
6. **Report.** Found a problem in your own work and can fix it within the task → fix it before the report. The fix changes what
   the user already accepted → ask first. The user is going to check it themselves → say first what is not done.
   Then briefly, a line each: what was checked and how, which step was skipped and why.

Run long checks one at a time, not in parallel. Do not cut the test set because of load.
Commit and push only on an explicit request.
