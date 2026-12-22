---
name: nuxt-landing
description: Start or migrate a static Nuxt 4 + Tailwind 4 + TypeScript landing, portfolio or promo site with several languages, SEO, chat link previews, Vitest + Playwright in five browsers, Docker screenshot baselines and GitHub Pages deploy on a custom domain. Use for новый лендинг, новый сайт, сайт-визитка, портфолио, перенести сайт на Nuxt, настроить SEO / превью / деплой на GitHub Pages для такого сайта.
---

# Nuxt landing

A set proven on two live sites: one made the regular way, the other moved pixel by pixel.
Paths are in `~/.agents/projects.local.json`, the Nuxt projects. If they are on this disk, they are the reference: read them, do not write from memory.
**Read only**, change nothing there.

The frame from `templates/` is copied into the project and lives there. Rules and skills come from `~/.agents` through the adapter.
Someone else will change the code, for example the site owner → after handing over, the `adapt-project` skill, "open the project for others".

## 1. Ask first (once, briefly)

- A new site or moving an existing one? Moving → must it match the old one pixel by pixel (decides fonts, images, previews)?
- Languages, and which one is at `/`.
- Themes, one or two: decides the theme script before the first paint and the tokens.
- Who will change the site later: decides where the rules live.
- Domain, repository, owner (who has admin rights to Settings).

Only the frame, rules and checks come from the reference sites, not their look or logic.
The look comes from the project's `DESIGN.md` and the `design` pack.

## 2. Frame

From `templates/` (placeholders `__SITE_NAME__`, `__SITE_NAME_RU__`, `__DEV_PORT__`, `__PREVIEW_PORT__`, `__THEME_COLOR__`, `__PROJECT__`,
`__H1_*__`, `__PURPOSE__`, `__DATE__`: replace all, then `grep -rnE '__[A-Z0-9_]+__' --exclude-dir=node_modules .` finds nothing):

| Template | Where |
|----------|-------|
| `nuxt.config.ts`, `playwright.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `.prettierrc.js`, `.editorconfig`, `.env.example`, `.prettierignore` | root |
| `specify/constitution.md` | `.specify/memory/` |
| `github/deploy.yml` | `.github/workflows/` |
| `scripts/visual.sh` | `scripts/` |
| `locale.ts` | `app/utils/`, the script that picks the language before the first paint |
| `seo.spec.ts` | `test/e2e/`; the `Person` and `ProfilePage` part is for a portfolio, on another site check your own schema |
| `scripts/og-images.example.ts` | an example preview generator; rewrite it for your first screen |

Packages: `nuxt`, `@nuxtjs/i18n`, `@nuxtjs/seo`; dev: `@nuxt/eslint`, `@nuxt/test-utils`, `@vue/test-utils`,
`happy-dom`, `vitest`, `@playwright/test` (an **exact** version without `^`: the Docker image depends on it), `tailwindcss`,
`@tailwindcss/vite`, `prettier`, `prettier-plugin-tailwindcss`, `serve`, `typescript`, `vue-tsc`.
The regular way adds `@nuxt/fonts` and `@nuxt/image`.

`package.json` scripts: `references/package-scripts.json`.

The adapter comes from the `adapt-project` skill: packs `core`, `vue`, `nuxt`, `design`; commands, ports, screens
(languages × themes) and which option for images and fonts from `nuxt.md` applies.

The project's `CLAUDE.md`: what the site is, commands, ports, a link to `DESIGN.md` as the main source of style.

## 3. Work

The `sdd` skill: a new section → spec → plan → tasks → code. Small things go without a spec.
Every "done" goes through `quality-gate`: `npm run check` in full, and your own eyes in the browser at 1440 / 1024 / 390
in all languages and themes.

Pixel by pixel: the old site goes to `.legacy/` (in `.gitignore`), a temporary Playwright project captures
it and the new one in the same frames until they match; after the owner approves, the comparison is deleted and
screenshots of the new site become the reference.

## 4. Publishing

`references/deploy.md`: GitHub Pages, own domain, DNS, HTTPS.

## 5. Pitfalls

`references/gotchas.md`: read it before the first build and before the first CI run. Each point cost hours.
