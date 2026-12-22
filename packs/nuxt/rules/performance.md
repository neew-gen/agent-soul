---
description: "Speed of a Nuxt page: first screen, hydration, data, weight"
paths:
  - "app/pages/**"
  - "app/components/**/*.vue"
  - "nuxt.config.ts"
---

# Page speed

Prevents the usual mistakes. To measure and fix something slow: the `performance-check` skill.

- **First screen.** The main image is in the server HTML, not lazy, with `fetchpriority="high"` or preload. Images below are `loading="lazy"`.
- **No shifts.** Every image, video and embed has a size or `aspect-ratio`. A skeleton is as tall as the content.
- **Hydration.** Heavy components below the first screen: `<LazyX hydrate-on-visible>`. Never on the first screen or on what must answer at once.
- **Data.** `pick` or `transform` keep only the fields the page shows: the rest goes to the visitor in the payload. Independent requests run in parallel.
- **Weight.** Before a library: what does it add to the page? Charts, editors and maps load on demand. Import one function, not the whole package.
- **Third-party scripts** load after the page is usable, and only with a reason.
- **Animation:** `transform` and `opacity`, not `top`, `height` or `margin`.
