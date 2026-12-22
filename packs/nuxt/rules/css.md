---
description: "Tailwind by default, own classes in kebab-case, colors only from the theme"
paths:
  - "app/**/*.css"
  - "app/**/*.vue"
---

- layout, spacing and simple typography: Tailwind; an own class in `main.css` (`@layer components`) only for what
  utilities make unreadable: complex drawings, gradient text, overlays of the first screen
- a second theme (if any): an own `@custom-variant` by an attribute on `<html>`, in CSS `html[data-…] .x`
- font sizes: `text-[length:…]` or `text-[15px]`; named ones like `text-sm` also change line-height
- names: kebab-case with single dashes, no BEM (`--`, `__`). Exception: Tailwind theme variables `--text-x--line-height`
- colors and fonts: `@theme` tokens, the second theme overrides the same tokens; no hex in classes (`text-[#…]`)
- before writing markup, read the visual canon named in the adapter
