---
description: "Next.js 16 App Router: structure, server and client, caching, what changed since 14 and 15"
paths:
  - "src/app/**"
  - "app/**"
  - "next.config.ts"
  - "proxy.ts"
  - "src/proxy.ts"
---

# Next.js 16

Docs of the installed version lie in `node_modules/next/dist/docs/`: read them before using an API, memory is about older versions.

**Changed since 14 and 15**

- `middleware.ts` → `proxy.ts`, function `proxy`. It redirects; it is not the place that protects data.
- `params`, `searchParams`, `cookies()`, `headers()` are promises: `await`.
- `next lint` is gone and `next build` does not lint. Turbopack is the default, a custom `webpack` config breaks the build.
- `revalidateTag(tag, 'max')` takes two arguments; `updateTag` in a Server Action shows the author their own change at once.
- `next/image`: `priority` is deprecated, see `performance.md`.

**Settings of a new project:** `cacheComponents`, `partialPrefetching`, `reactCompiler` (needs `babel-plugin-react-compiler`), `typedRoutes`.
Static export (`output: 'export'`) works without the first two, and without proxy, redirects, cookies and Server Actions.

- **Structure: page first.** The code of a page lies next to its `page.tsx` in `src/app/`: a folder without `page.tsx` is not an address.
  A page at the root of a segment gets its own `(group)`. A second page needs it → `src/components/` or `src/lib/`, not earlier. No barrel `index.ts` files.
  Not FSD: its `app` and `pages` layers clash with the folders of Next.
- **Types of a page:** global `PageProps<'/[lang]'>`, `LayoutProps<…>`, no import.
- **Server by default.** `'use client'` goes on the smallest interactive piece: everything it imports goes to the browser.
  Props across the border are serialisable and hold only the needed fields. Server markup goes into a client component as `children`.
- **Secrets and the database:** only in modules with `import 'server-only'`.
- **Caching** is explicit: `'use cache'` + `cacheLife` + `cacheTag`. Whatever depends on the request stands inside `<Suspense>` with a fallback of the same height.
- With `cacheComponents` the previous page stays mounted but hidden: its state lives on, its effects are cleaned up. Stop sound and loops in the cleanup.
- **Browser-only library** (canvas, map, editor): `dynamic(() => import('./X'), { ssr: false })` in a client file, created in an effect, destroyed in the cleanup.
- **Hydration.** Server and browser render the same thing. A warning is an error.
- `error.tsx`, `not-found.tsx` and `loading.tsx` exist where they can happen.
- Links: `<Link>`. Before a new package: does Next already do it?
