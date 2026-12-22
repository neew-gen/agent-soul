---
description: "Speed and resilience of the server: indexes, long lists, event loop, timeouts, queues"
paths:
  - "**/*.service.ts"
  - "**/*.processor.ts"
  - "**/*.entity.ts"
  - "**/migrations/**"
---

# Server speed

Prevents the usual mistakes. To measure and fix something slow: the `performance-check` skill. Queries themselves: `database.md`.

- **Index.** A new filter, sort or foreign key on a table that grows → is there an index for it? Check with `EXPLAIN` on realistic data.
- **Lists** always have a limit on the server. A long feed pages from the last row, not by `OFFSET`.
- **Event loop.** No heavy computation, synchronous file or crypto calls and no huge JSON inside a request → queue or worker.
- **External service**: a timeout always; a retry only if repeating is safe, with a growing delay and a limit. It is down → the rest keeps working.
- **Transaction** is short: no network calls inside.
- **Queue job**: safe to repeat, limited attempts, a failed one is visible and not lost.
- **Cache** only after a measurement. Name what clears it. A personal answer never gets into a shared key.
- **Parallel** work over a list has a limit: `Promise.all` over a thousand rows takes all the connections.
