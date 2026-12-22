---
description: "Tests: Vitest globals, no comments, check what the user sees; screenshots are the reference"
paths:
  - "**/*.spec.ts"
---

- Vitest (`test/nuxt/*.spec.ts`): `describe`, `it`, `expect`, `vi` are global, do not import them
- `import` first, then `vi.mock` and the rest
- do not mock child components; find elements by role and text, not by CSS classes
- test names in English; other languages are fine in fixtures
- no comments
- a test checks behaviour, not that a function was called
- a new test is green → break the code it guards and make sure the test fails; then restore the code.
  Still green → rewrite the test
- Playwright (`test/e2e/`): the user's path in all projects (Chrome, Firefox, Safari, Pixel, iPhone), on the static build
- Screenshots (`test/visual/`, tag `@visual`): taken only in the Playwright Docker image (`npm run test:visual`),
  on macOS they differ. Update the reference (`--update-snapshots`) only when the look changes on purpose,
  and show the user the diff before and after
