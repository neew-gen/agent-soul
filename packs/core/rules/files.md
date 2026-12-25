---
description: "Common code rules: folders, types, constants, naming"
---

- comments, JSDoc, `describe` / `it`: only in English
- folders of similar files are plural: `composables`, `types`, `utils`
- in Nuxt import from `app` through `~/`, and only where there is no auto-import
- types live in the project's types folder (in Nuxt `app/types/*.ts`); a type used once stays inline
  (React differs: props and the place of types are in the `react` pack)
- prefixes: `interface` → `I` (`IProps`), `type` → `T` (`TLanguage`), `enum` → `E`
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
- `await` stands on its own line: `const client = await getClient()`, then `await client.rpc(...)`. Never an `await` inside another
  `await`, `(await x).y` or an `await` hidden in an object or an argument. Tests may keep `expect(await …)`. Close it with `no-restricted-syntax`
- `components/ui` has no imports and names of concrete site sections
- a new name (role, entity, field, class) → find what the project already calls it and take the same word
- a name says what the thing is to somebody who sees only this line: no jokes from the interface text, no metaphors (`printer` for loading).
  A framework has a usual word → take it (`initialState`, `reducer`). Do not shadow browser and language globals (`window`, `parent`, `event`)
- a new module → before the code show the user a short table: name → what it means. Agreed words go to the project's glossary
- a remark about one screen → change the place of use, not the shared component, style or icon. Other places need the shared file
  and nobody said "everywhere" → ask
