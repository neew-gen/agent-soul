---
description: "NestJS: where a query, a calculation and a background job live, names, module borders"
paths:
  - "**/*.module.ts"
  - "**/*.service.ts"
  - "**/*.processor.ts"
  - "**/*.gateway.ts"
---

# NestJS modules

A module is one area: controller, service, module, a processor if needed, and `libs/` with
`classes`, `constants`, `types`. The project is laid out differently → follow it.

| What | Where |
|------|-------|
| scenario, transaction, other services | service |
| repeated database queries | one manager or repository per module |
| pure calculations and checks | a class without infrastructure; the front needs it too → the shared package |
| background work | a processor that calls the service |

- A service comes through dependency injection, `new Service()` only in a unit test.
- One service or class per area, not per verb: no `create-order-manager` and `cancel-order-lib` side by side.
- A method is named after what it does for the user: `refundOrder`, not `process` or `handle`.
- One concept is one word in the table, entity, type and variable.
- A method that only passes arguments on is not needed.
- Names of queues, events and tables follow their neighbours.
- Modules need circular imports → check the borders first, `forwardRef` is the last resort.
