---
description: "Versions, TypeScript 7 next to 6, ESLint, checks of a Next project"
paths:
  - "package.json"
  - "tsconfig.json"
  - "eslint.config.mjs"
---

# Tooling

- **TypeScript 7 breaks ESLint.** `typescript-eslint` works only below 6.1, so both are installed, as the Next docs advise:
  `"@typescript/native": "npm:typescript@7.1.2"`, `"typescript": "npm:@typescript/typescript6@6.0.2"`. `tsc` is then version 7, ESLint uses 6.
  Tried on 2026-12-24 with Next 16.5.3, React 19.3.1 and ESLint 10: types, lint and build pass. npm warns about peer versions, that is expected.
  `typescript-eslint` accepts 7 → remove the aliases.
- **ESLint, not Biome:** React's own rules about effects and purity are complete only in ESLint. Flat config:
  `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`, then `eslint-config-prettier/flat`.
- **Readability is linted from the first commit**, green tests say nothing about it: `max-len` 140, `max-params` 3, `max-lines` 300, `complexity` 12,
  `max-statements-per-line` 1, `one-var: never`, `no-nested-ternary`, `id-length` 2 (except `x`, `y`, `i`, `a`, `b`), `id-denylist` for empty names
  (`one`, `data`, `item`, `res`). A prototype that is kept gets cleaned before anything is built on it.
- `tsconfig`: `strict`, `module: preserve`, `moduleResolution: bundler`, `noUncheckedIndexedAccess`, no `baseUrl`, `types` listed by hand.
- `next typegen` before a separate `tsc --noEmit`, otherwise `PageProps` and routes are unknown.
- `npm run check` = types, lint, unit tests, build, e2e. The build does not lint by itself.
- `next dev` keeps its own block in `AGENTS.md`. The project has its own rules → decide once: keep the block or `agentRules: false`.
