---
description: "Shared types as the API contract between backend and frontend in a monorepo"
paths:
  - "packages/**/*.{ts,vue}"
---

# The API contract is a shared type

A request or response type exists once, in the shared package. Backend and frontend import it instead of describing it again.
A field changed → TypeScript shows every place that broke on both sides.

## Order for a new endpoint

1. Shared package: `T<Entity><Action>Body` / `Query` / `Response`, enums next to them.
2. Backend, input: a validated DTO class `implements T…Body`. The compiler checks the type, the validator checks the data.
3. Backend, output: the controller and service methods return `Promise<T…Response>`. Without an explicit type the contract does not hold.
4. Frontend: the API method takes `T…Body` and gives `T…Response`. The component takes the type from the same place.
5. Tests: fixtures are typed by the contract, no `as any`.

## Rules

- The contract describes what the client sees, not the table. The entity and its fields do not leave the backend.
- Describe what really arrives as JSON: a `Date` arrives as a string unless someone converts it; `undefined` disappears.
- Variants of a response are a discriminated union with a common field, not a set of optional fields.
- A part of a shared type is `Pick` / `Omit` / `T['list'][number]`, not a copy. A component has no own `type A | B` for an API response.
- Pagination, `id`, key are shared base types. Check them before starting new ones.
- An `as` cast at the border hides a mismatch of the contract. You need `as` → check the type itself first.
- A shared type does not check data at run time. The backend validates outside input; whoever receives another service's answer validates it.

## Changing the contract

- The feature is not released → the new format everywhere at once: shared package, backend, frontend, tests, data. No `old | new`.
- Released → open tabs and apps still send the old one. Add the new first, then move the clients,
  then delete the old.
- After the change check the types of **all** packages, not only the one you worked in.
