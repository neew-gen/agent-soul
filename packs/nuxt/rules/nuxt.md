---
description: "Nuxt 4 rules from the official docs: structure, SSR, hydration, performance"
paths:
  - "app/**"
  - "i18n/**"
  - "nuxt.config.ts"
---

# Nuxt 4

Source: https://nuxt.com/docs/4.x, Best Practices. A page as Markdown: `https://nuxt.com/raw/docs/4.x/<path>.md`.
Not sure about an API → read the version 4 docs, do not write from memory.

- **Structure.** App code in `app/`, texts in `i18n/locales/`, tests in `test/nuxt`, `test/e2e`, `test/visual`.
- **Auto-import.** Do not import Vue, Nuxt, `app/components`, `app/composables`, `app/utils`. Import types explicitly: `~/types/…`.
- **Component name = path:** `components/home/Hero.vue` → `<HomeHero>`.
- **Hydration.** Server and browser render the same thing. `window`, `localStorage`, dates and `Math.random()` are banned in
  setup: use `useCookie`, `useState`, `onMounted`, `<ClientOnly>`. A hydration warning is an error, tests fail on it.
- **Theme.** A script in `<head>` sets the theme attribute on `<html>` before the first paint; Vue only reads and switches it.
- **Data.** `useFetch` / `useAsyncData`, not a bare `$fetch` in setup.
- **State.** No module-level `ref`: on the server all visitors share it. Shared state is `useState`.
- **Links:** `<NuxtLink>`, internal paths through `useLocalePath()`. Anchors on the same page: `<a href="#…">`.
- The adapter says which of the two options below applies.
- **Images and fonts (regular site):** `@nuxt/image` (added with the first photo) and `@nuxt/fonts`.
- **Images and fonts (pixel-perfect copy of a reference):** images as they are in `public/images/`, font files
  in `public/fonts/` + `assets/css/fonts.css`. Neither `@nuxt/image` nor `@nuxt/fonts`: recompression and metric
  fallback fonts differ from the reference.
- **Build.** The site is static: `nuxt generate`. No server routes.
- Before a new module: does Nuxt or an installed module already do it?
