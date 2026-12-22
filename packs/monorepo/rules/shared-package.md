---
description: "What belongs in the shared package of a monorepo and what does not"
paths:
  - "packages/common/**"
  - "packages/shared/**"
---

# Shared package

It reaches the browser, whole or in parts. Treat everything in it as public.

| In the shared package | Not in the shared package |
|-----------------------|---------------------------|
| API contracts, enums | secrets, keys, addresses of internal services |
| rules and calculations both sides need | fraud protection and its thresholds |
| "is it allowed" checks the front shows and the back repeats | unreleased features and their data |
| page paths, texts for both sides | code with a database, DOM, Nest, Vue |

- **The server does not trust the client.** The calculation is shared, but the backend repeats it on its own data for every action.
- An "is it allowed" check is thin: takes ready values, returns the result and the reason. One for the button and the server.
- Only one side needs it → it lives in that side's package. Before a new export find uses in both, tests do not count.
- Data is not copied. Moved to the shared package → deleted the old copy.
- Lay it out by features: types, enums, constants and calculations of one feature in one folder, not one `types/` for the package.
- As few dependencies as possible, no side effects on import: each one reaches both the browser and the server.
- The front gets large reference data by a request or a separate chunk, not in the first bundle.
- "The project has nothing like it" only after a search through all packages: paths, keys and enums often lie in the shared one.
