---
description: "Shape of a React component: order, props, handlers, effects, what the compiler and the linter already do"
paths:
  - "**/*.tsx"
---

# React component shape

Source: https://react.dev (19.3). Not sure about an API → read the docs, do not write from memory.

1. One exported component per file, named export. Default export only where the framework asks for it.
2. Props: a plain function with a typed parameter, `({ id, title }: IProps)`, with `interface IProps` right above it in every component, even for one prop. `children: React.ReactNode`. No `React.FC`, no `forwardRef`: `ref` is an ordinary prop.
3. The body runs again on every render, it is not Vue's `setup()`: no side effects, no `Math.random()` or dates, no reading or writing `ref.current` there.
   Order: hooks → derived values → handlers → early returns → markup. No hook after a return.
4. State is a snapshot: a setter does not change the variable at once. The next value depends on the previous → `setCount(count => count + 1)`.
5. Never mutate state or props: a new array or object instead of `push` and `obj.x =`.
6. Handler names are verbs: `selectGroup`. A prop that receives a handler is `onSelect`. A one-liner goes straight into the markup.
7. Lists: a stable `key` from the data, not the index. To reset a component, change its `key`.
8. React Compiler is on → no `useMemo`, `useCallback`, `memo` in new code, except where an effect needs a stable value.
9. Conditional classes: a map from the value to full class strings. `cva` only for a component with several independent variants,
   `tailwind-merge` only where a caller passes `className`.
10. Text from outside is never put through `dangerouslySetInnerHTML`.

## Not like in Vue

The user writes Vue too, and the `nuxt` pack says otherwise. In React:

| | Vue | React |
|---|-----|-------|
| props | types inline in `defineProps<{ … }>()` | `interface IProps` above the component |
| the component | a file with `<script setup>` | `export function Name({ … }: IProps)`, a declaration, not an arrow |
| functions inside | arrows | arrows too: `const play = () => …` |
| events | `emit` | a prop `onSelect` |
| types | the project's `types` folder | next to the code that uses them; shared only when a second page needs them |
| refs | the name of the value | `…Ref`: `containerRef`, `gameRef` |

## Effects

The last resort: most components have none. Before writing one, name what outside React it connects to (a canvas, a socket,
a browser API). No answer → no effect, use the list below. A needed one goes into its own hook (`usePhaser`), not into the component.
It always cleans up after itself: in development Strict Mode runs setup → cleanup → setup.

- derived value → count it during render
- reaction to a click → in the click handler
- reset on a changed prop → `key`
- a value the effect reads but must not react to → `useEffectEvent`
- an outside source of values (`localStorage`, an engine's events) → `useSyncExternalStore`: `subscribe` outside the component,
  `getSnapshot` returns the same object until something changed, the server snapshot is the default value

`eslint-plugin-react-hooks` catches most of this. Do not silence it: fix the cause.
