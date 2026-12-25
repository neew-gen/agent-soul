---
description: "Tailwind 4 in Next: tokens, class names, own CSS"
paths:
  - "src/**/*.css"
  - "src/**/*.tsx"
---

# Tailwind 4

- Setup is in CSS: `@import "tailwindcss"` in `globals.css`, `@tailwindcss/postcss`. No `tailwind.config.js`.
- Colors, fonts, sizes: `@theme` tokens. A token that points to another variable (a `next/font` one): `@theme inline`. No hex in classes.
- A second theme overrides the same tokens; the variant is `@custom-variant`.
- Class names are found as plain text: never build them (`bg-${color}`). A map from the value to the full class.
- A repeated set of classes → a component, not `@apply`. `@apply` only for somebody else's markup.
- Own CSS only for what utilities make unreadable: `@utility` or `@layer components`, names in kebab-case.
- A block that lives in columns of different width: `@container`, not screen breakpoints.
- Sorting: `prettier-plugin-tailwindcss`, last in the list, with `tailwindStylesheet`.
- Before writing markup, read the visual canon named in the adapter.
