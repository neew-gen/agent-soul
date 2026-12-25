---
description: "Speed of a Next page: images, fonts, weight, third-party scripts"
paths:
  - "src/app/**"
  - "src/**/*.tsx"
  - "next.config.ts"
---

# Page speed

Goals for three quarters of visits: LCP 2.5 s, INP 200 ms, CLS 0.1. To measure and fix: the `performance-check` skill.

- **Images:** `next/image` with `sizes`. The main one: `loading="eager"` + `fetchPriority="high"`, not `priority`. Remote addresses only through a narrow `remotePatterns`.
- **Fonts:** `next/font`, a variable font, `subsets` with every language of the site, joined to Tailwind through `@theme inline`.
- **Weight:** a small `'use client'` border. A heavy library loads on demand; a likely next step may preload it on hover. `next build --analyze` shows what got in.
- **Shifts:** a skeleton and a `Suspense` fallback are as tall as the content.
- **Third-party scripts:** `next/script` in the layout that needs it, `lazyOnload` for what can wait.
- **Animation:** `transform` and `opacity`, with `prefers-reduced-motion`.
