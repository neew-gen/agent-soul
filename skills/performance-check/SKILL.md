---
name: performance-check
description: >-
  Find out what is slow and prove the fix with numbers: page load and interaction, API response time, database queries,
  realtime and long sessions. Measure, find the cause, fix one thing, measure again. Use when something is slow or got
  slower, before a release of a heavy page or endpoint, and for проверь скорость, проверь производительность, тормозит,
  медленно грузится, долгий запрос, оптимизируй, нагрузочный тест, performance, Core Web Vitals, slow query,
  /performance-check. Not for a bug that gives a wrong result — that is root-cause.
---

# Performance check

**No number, no optimization.** Measure → cause → one change → the same measurement. The gain is within the noise → undo the change.
Already good → say so and stop.

Asked only to check → report, change nothing. Read only the section the task touches.
Commands, addresses and test data are in the adapter. **Load goes only to localhost, never to production.**

Marks: `~/.agents/rules/check-coverage.md`, kind `speed`. A mark exists → measure only the pages and endpoints the changes reach and compare
with the numbers in its note. Something is slow right now → measure it, whatever the mark says.

## Conditions

- Measure a production build, not the dev server. Same machine, same data, nothing heavy running next to it.
- At least 5 runs, compare medians. One run proves nothing.
- Write the conditions next to the number: build, device profile, amount of data.
- Lab numbers find the cause. How real users feel it is known only from field data (Search Console, own monitoring). No such data → say so.

## Page

`node ~/.agents/skills/performance-check/scripts/measure.mjs page <url> [--runs 5] [--desktop]`, from a project that has Playwright.
It loads the page cold as a mid-range phone on a slow network and prints medians.

| | Good | Poor |
|---|---|---|
| LCP, the main content is visible | ≤ 2.5 s | > 4 s |
| INP, answer to a tap (field data) | ≤ 200 ms | > 500 ms |
| CLS, layout shift | ≤ 0.1 | > 0.25 |
| TBT, blocked main thread (lab hint for INP) | ≤ 200 ms | > 600 ms |

- **LCP**: which part is long: server answer, late discovery, download, or rendering? The main image is in the HTML, not lazy, `fetchpriority="high"`, of the right size.
- **INP / TBT**: long tasks over 50 ms, heavy third-party scripts, hydration of what nobody sees yet. Click through the main actions with a slowed CPU.
- **CLS**: media without dimensions, late banners, a font that changes the size of the text.
- **Weight**: look at the largest files the script prints. A library for one function, a whole icon set, data the page does not show.

## API

`node ~/.agents/skills/performance-check/scripts/measure.mjs api <url> [--requests 200] [--parallel 10]`: p50, p95, errors. GET only, localhost only.

- Look at p95, not at the average. Take the limit from your own baseline plus headroom, not from the ceiling.
- Where the time goes: database, external service, own code? Log the duration of each part, then fix the longest.
- Heavy computation, large JSON or synchronous file and crypto calls block Node for everyone → move them to a queue or a worker.
- Independent requests go in parallel, with a limit. An external call has a timeout.
- Cache is the last step: first name who clears it and when, and whether the answer is personal.

## Database

1. Count the queries of one user action. Grows with the number of rows → a query inside a loop.
2. Find the expensive ones: `pg_stat_statements` by total time, or the slow query log. Do not guess by eye.
3. `EXPLAIN (ANALYZE, BUFFERS)` on data of a realistic size: on an empty database everything is fast. `ANALYZE` really runs the
   query, so a write goes into a transaction with `ROLLBACK`.
4. Read the plan: a full scan of a large table for a few rows, estimated and actual rows far apart, a sort on disk.
5. Index for the filter and the order together. Check that the plan uses it. Each index slows writes: remove unused ones, with consent.
   On a live table create it `CONCURRENTLY`, outside a transaction.
6. Long lists page from the last row (`WHERE (created_at, id) < …`), not by `OFFSET`.
7. Slow only under load → locks, long transactions, a full connection pool.

## Realtime and long sessions

- Frames: record the heaviest scene on a slowed CPU, 60 fps means 16 ms per frame. Animate `transform` and `opacity`.
- Memory: repeat one action 20–30 times, force garbage collection, compare. Keeps growing → forgotten listeners, timers, subscriptions.
- WebSocket: messages per second and their size. Send the change, not the whole state; join frequent updates.
- Connection drops: reconnect with a growing random delay, no duplicate subscriptions, state restored.

## Report

Table: what, before, after, limit, conditions. Then the cause in one line and what was not measured.
Something worth guarding → propose a limit in CI: page weight or number of queries. Time in CI is noisy, use it as a warning only.
