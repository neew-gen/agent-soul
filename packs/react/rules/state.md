---
description: "Where React state lives: derived, local, URL, server, context, store; forms"
paths:
  - "**/*.tsx"
  - "**/*.ts"
---

# State

Take the first one that fits:

1. Can be counted from what is there → count it, do not store.
2. One component → `useState`. Several values change together → `useReducer`.
3. Neighbours → the closest common parent.
4. Must survive a reload or be shared by a link (tab, filter, page) → the URL. Many such parameters → `nuqs`.
5. Data from the server → a Server Component reads it, props carry it down. TanStack Query only for what the server render cannot do:
   polling, endless lists, a cache shared by client screens. Do not copy server data into a store.
6. Rarely changes and many need it (theme, language, player) → context. Passing `children` often removes the need.
7. Changes often and distant components need parts of it → Zustand, always read through a selector.

A store is not the default, as Pinia is in Vue: a small app usually stops at step 6.

- Server rendering: no state in module variables, all visitors share it. A Zustand store is made by a factory inside a client provider
  (`useState(() => createStore())`), Server Components neither read nor write it.
- A fast engine (game, editor, map) keeps its state to itself. React gets only the events it shows, not every frame.

## Forms

`<form action>` + `useActionState`, native `required` and `type`, the same schema checked again on the server.
Fields reset after the action: return the values and pass them as `defaultValue`. Expected errors are returned, not thrown.
React Hook Form only for long or dynamic forms with a check on every keystroke.
