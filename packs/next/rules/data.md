---
description: "Data in Next: Server Actions, Route Handlers, checks, Supabase"
paths:
  - "src/app/**/route.ts"
  - "src/**/actions.ts"
  - "src/**/*.server.ts"
  - "supabase/**"
---

# Data

- Read: a Server Component, independent requests in parallel. Change: a Server Action. An address for somebody else or for `sendBeacon`: a Route Handler.
- A Server Action is a public POST: inside each one check the input with a schema, then who it is, then whether this is theirs.
  A check in a layout or in `proxy.ts` does not count.
- One `server-only` layer talks to the database and reads `process.env`. It returns only the fields the screen shows. Actions stay thin.
- `NEXT_PUBLIC_*` is built into the page: never a secret.

## Supabase

- `@supabase/ssr`: one client for the browser, a new one per request on the server.
- On the server `getClaims()` checks who it is, `getUser()` brings the fresh record. Never trust `getSession()` there.
- The publishable key is public, only row level security protects the data. The secret key bypasses it: `server-only`.
- RLS on every table: a policy per operation with `to` and `with check`, `(select auth.uid())`, an index on the policy's columns. Never decide by `user_metadata`.
- An anonymous user has the role `authenticated` too: tell them apart by `is_anonymous`. Sign-up is limited per IP and needs a captcha against abuse.
- The schema changes only through migrations in `supabase/migrations/`, types are generated from it.
- What a visitor must not forge (score, price, role) is written by a server function, not by the browser.
