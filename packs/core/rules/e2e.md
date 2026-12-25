---
description: "E2E tests: own data, failures, a time limit, working out a failure"
paths:
  - "**/e2e/**"
---

# E2E

- Besides the happy path, check the refusals and bounds that matter. A disabled button shows the reason.
- A test creates its own data and does not count on leftovers from others.
- Two participants → two browser contexts, both see the result.
- Run narrowly: a file or a tag, in the background, with an overall time limit, and watch the log. No output for long → stop and find out why.
- It failed → prove the cause by the trace, log or network, then fix and repeat only that test. Retries and pauses hide the cause.
- You reverted the fix and the test is green → the fix is not needed.
- The app has sound → it stays silent by itself when `navigator.webdriver` is set. A mute in the test setup is not enough: one-off scripts forget it.
