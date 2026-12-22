---
description: "Common code rules: folders, types, constants, naming"
---

- comments, JSDoc, `describe` / `it`: only in English
- folders of similar files are plural: `composables`, `types`, `utils`
- in Nuxt import from `app` through `~/`, and only where there is no auto-import
- types live in the project's types folder (in Nuxt `app/types/*.ts`) with the prefix `T`, enums with `E`; a type used once stays inline
- arrays in types: `T[]`, not `Array<T>`
- no `any` and no `as any`. At the border (JSON, socket, another service) narrow to a described type at once;
  `unknown` is for errors and for the moment before narrowing
- `as const` only when literal types are needed
- boolean names: `is` / `has` / `can` / `should`
- convert to boolean with `Boolean(...)`, not `!!`
- a conditional object field: `key: condition ? value : undefined`, not a spread
- an `if` with a single `throw` is one line without `{}`
- a discriminated union goes through `switch`
- more than three parameters → one object
- `components/ui` has no imports and names of concrete site sections
- a new name (role, entity, field, class) → find what the project already calls it and take the same word
- a remark about one screen → change the place of use, not the shared component, style or icon. Other places need the shared file
  and nobody said "everywhere" → ask
