# Packs

Rules and skills that only some projects need. Nothing here loads by itself: the project adapter lists the packs
it uses, and the agent reads a file when the task touches it. Always-useful skills live in `~/.agents/skills/`.

| Pack | Rules | Skills |
|------|-------|--------|
| `core` | commit-message, code-comments, files, e2e, product-judgment-pushback | — |
| `vue` | vue-component-shape | vue-best-practices |
| `nuxt` (with `vue`) | nuxt, css, localization, performance, seo, test | nuxtjs-seo |
| `react` | react-component-shape, state | — |
| `next` (with `react`) | next, data, css, localization, performance, seo, test, tooling | — |
| `backend` | api, concurrency, database, nest-modules, performance, production | — |
| `monorepo` | contracts, shared-package, workspaces | — |
| `design` | ui-evidence | impeccable, unslop |

`description` and `paths` in a rule's frontmatter say when to read it. Paths are relative to the project root.
Project specifics never go here, only into the adapter.

## Third-party skills

Not copied into the public repository, get them from the source. Here they lie unmodified in `private.local/packs/<pack>/skills/`, linked to their packs.

| Skill | Source | Version | License |
|-------|--------|---------|---------|
| vue-best-practices | https://github.com/vuejs-ai/skills | `198f0cd` | MIT |
| nuxtjs-seo | https://nuxtseo.com, by the author of the Nuxt SEO modules | — | MIT, no license file at the source |
| impeccable | https://github.com/pbakaus/impeccable | 4.13.0, `4832897` | Apache 2.0 |
| unslop | Damir Sokolovsky (@heydamir) | `620163e` | CC BY 4.0, keep the attribution |

`impeccable` docs spell its launcher `.claude/skills/impeccable/scripts/impeccable`; from a pack it is
`packs/design/skills/impeccable/scripts/impeccable` in this set. Run it from the project root.
