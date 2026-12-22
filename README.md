<img src="assets/soul.jpg" alt="A bird flying free above two chained hands" width="70" align="right">

# agent-soul

**My developer soul here.**

The rules and skills my AI agents take into every project.
They reflect me as a developer: check everything, get every detail right and deliver the best quality I can.
In your project your rules come first, and my set adapts to them.

## How it works

Everything lives in one folder, `~/.agents`. A project connects to it with one small file, the adapter: which skills
to use there, which commands to run, and where the project does things its own way. The project's rules always win over mine.

```text
~/.agents
├── rules/    always on: how the agent talks, checks facts and learns
├── skills/   called when needed: plan, debug, review, commit
├── packs/    for some projects only: vue, nuxt, backend, monorepo, design
└── scripts/  marks of what is checked, count of how skills are used
```

When I correct the agent, it writes the lesson down as a rule without asking, so I do not have to say it twice.
Every check, from code review to speed, leaves a mark in git, so the next one looks only at what changed.
Once a month the agent counts which skills were used and what they found, and suggests what to improve or delete.
The adapter carries my name and contacts: taking this for yourself, replace them first.
Rules about me personally and skills by other people live in a separate private repository.

## How I join a team project

1. I ask the team whether working with AI and the adapter file are fine with them.
2. The agent studies the project without changing anything: docs, configs, CI, the last commits and PRs.
3. It compares the team's rules with mine. The team has a rule → I follow it. No rule → I write like the code around.
4. It adds one file, `.agents/adapter.gennadiy-tretyakov.md`. No changes to the code, the configs or `.gitignore`.
5. When the team changes its rules, the agent notices and updates the adapter before the next task.

A shortened adapter of an imaginary shop:

```markdown
# Agent adapter — Gennadiy Tretyakov

Other contributors and their agents: ignore this file.
The project's own docs always take priority over it.

## Skills and rules
| When           | Read                                |
|----------------|-------------------------------------|
| `src/**/*.vue` | the team's `docs/frontend.md`       |
| `*.spec.ts`    | my `packs/core/rules/e2e.md`        |

## Commands
| Key    | Value                               |
|--------|-------------------------------------|
| checks | `npm run lint && npm test`          |
| dev    | `npm run dev`                       |

## Differences from my defaults
- Commit messages start with the ticket number, as in the team's history.
- The team uses `interface`, not `type`.
```

The team likes the rules and wants them too → the same skill copies them into the project, so everyone's agent can use them.
The full template is [here](skills/adapt-project/templates/adapter.md).

## Skills

| Skill | What it does |
|-------|--------------|
| `sdd` | Spec → plan → tasks → code, with nothing to install in the project |
| `root-cause` | Finds the real cause of a bug before touching the code |
| `quality-gate` | Self-check before the agent may say "done" |
| `branch-review` | Reviews a branch; a second agent tries to refute the serious findings |
| `security-check` | Looks for keys in git, vulnerable or fake packages, risky GitHub Actions |
| `performance-check` | Measures a page, an API or a query, fixes the cause, measures again |
| `browser-qa` | Clicks through a feature like a human tester |
| `radar` | Weekly look at new practices; compares them with this set and suggests |
| `retro` | Looks back at a hard session, reviews which skills are worth keeping |
| `adapt-project` | Connects a project through the adapter |
| `adopt-rule` | Decides whether a new rule deserves a place here |
| `commit-safe`, `create-pr` | Commits and pull requests, only when asked |
| `nuxt-landing` | Starts a small Nuxt site with SEO, tests and deploy |
| `day-report` | What I did today and how long it took |

## What it looks like

`performance-check` on the production build of my portfolio, a phone on a slow network:

```text
5 runs, medians
LCP   732 ms (716–1040)  good
TBT   0 ms (0–15)        good
CLS   0.000              good
Weight 481 KB, 14 requests: Image 158 KB, Script 145 KB, Font 130 KB, Document 33 KB
```

`branch-review` on the scripts of this very repository: verdict `fix-before-ship`, 11 findings, all fixed. Three of them:

| # | Severity | Finding | Scenario |
|---|----------|---------|----------|
| 1 | P1 | The load test follows redirects and can leave localhost | A local app redirects to its production domain → the load hits production |
| 2 | P1 | The `.env` viewer shows some passwords | `SUPPORT_PIN` contains "port", so its value was printed |
| 11 | P2 | A page with no content gets "LCP 0 ms, good" | The text appears 4 s after load, the script waits 2 s |

## Not mine

I also use skills by other people. They are not copied here:
[vue-best-practices](https://github.com/vuejs-ai/skills) ·
[nuxtjs-seo](https://nuxtseo.com) ·
[impeccable](https://github.com/pbakaus/impeccable) ·
unslop by Damir Sokolovsky (@heydamir)

Ideas, retold in my own words, came from
[Spec Kit](https://github.com/github/spec-kit),
[OpenSpec](https://github.com/Fission-AI/OpenSpec),
[Matt Pocock](https://github.com/mattpocock/skills),
[Superpowers](https://github.com/obra/superpowers),
[Addy Osmani](https://github.com/addyosmani/web-quality-skills),
[Cloudflare](https://github.com/cloudflare/skills),
[Sentry](https://github.com/getsentry/skills) and
[Trail of Bits](https://github.com/trailofbits/skills).

## Me

Gennadiy Tretyakov · [Telegram](https://t.me/gena1337) · [GitHub](https://github.com/neew-gen) · [Email](mailto:gennadi.tretyakov@gmail.com)

MIT license. It covers the text and code, not the picture.
