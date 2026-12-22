---
description: "Database: queries, selected fields, pagination, migrations (examples for TypeORM and PostgreSQL)"
paths:
  - "**/*.service.ts"
  - "**/*.manager.ts"
  - "**/*.entity.ts"
  - "**/migrations/**"
---

# Database

## Queries

- **A new query is the last option.** First see what this handler has already loaded: add a field to `select` or
  compare the `id` you have. Before handing over, list all queries of the handler; two about one fact → delete one.
- Select only the fields you need. A relation is needed for a filter → join without selecting its columns.
- A query inside a loop → one query for all `id`s.
- Pagination: the count and the page come from the same filter, the order is unambiguous (`created_at`, then `id`).
- In raw SQL, full names of tables and columns, values only as parameters.
- Change: `update` with a condition, not loading the entity and `save`. `save` is for a new record.
- After a write do not edit the loaded object by hand. Fresh data is needed → `RETURNING` or read again.
- No `undefined` in a condition: the ORM may skip it or turn it into `NULL`. In tests, `toStrictEqual`.

## Migrations

- Only through a migration, `synchronize` is off. Check that a new migration is registered and runs.
- The feature is not released → one migration with the final schema. Released → do not change the old one, write a new one.
- `NOT NULL` on a filled table: a temporary value for old rows, then remove the `DEFAULT`.
- Deleting a column is a separate release, when the code no longer reads it.
- Deleting or rewriting data in a live database only on request and after a backup.
