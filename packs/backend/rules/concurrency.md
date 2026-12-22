---
description: "Races: money, stock, statuses, one-time coupons, reserves"
paths:
  - "**/*.service.ts"
  - "**/*.manager.ts"
  - "**/*.processor.ts"
---

# Races

"Read → check → write" breaks on two simultaneous requests: both saw 100, both took 100.
An ordinary transaction (READ COMMITTED) does not help, nor does a request limit: there is a second handler, a second person and a queue.

One of three ways:

1. **Lock the row** before the check, in the same transaction (`pessimistic_write`, `SELECT … FOR UPDATE`).
2. **An atomic condition**: `UPDATE … SET balance = balance - $2 WHERE id = $1 AND balance >= $2`, then check the number of
   changed rows. The same for a status: `WHERE status = 'ready'`.
3. **A unique index** for "give once".

- `increment` / `decrement` are atomic but do not protect from going negative.
- Lock several rows in the same order everywhere, by `id`. No external requests under a lock.
- A background job may run twice: a repeat must not change the result.

## Reserve

You freeze money or goods → list every path that ends without success: cancelled by the buyer or the seller, expired,
the product deleted, the user deleted, the queue job. On each of them everything comes back: money, stock, coupons.

## Test

Mocks do not catch a race. Two parallel requests on a real database, then the value in it: taken exactly once.
The project has no way to run tests → do not set one up yourself, check with a temporary script and say so in the report.
