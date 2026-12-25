---
description: "Tests of a Next project: what goes to Vitest and what to Playwright"
paths:
  - "**/*.spec.ts"
  - "**/*.spec.tsx"
  - "**/*.test.ts"
  - "**/*.test.tsx"
---

- Vitest: logic and client components. Async Server Components are not supported there: check them in Playwright
- Playwright runs on `next build && next start`, not on the dev server
- find elements by role, then label, then text; a test id is the last option
- with `cacheComponents` the previous page stays hidden in the DOM: look only for visible elements
- wait with `expect(locator)`, never with a pause
- every e2e collects console errors, hydration included, and there must be none
- test names in English, no comments; a test checks behaviour, not that a function was called
- a new test is green → break the code it guards and make sure it fails; then restore the code
