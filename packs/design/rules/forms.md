---
description: "Forms, errors and actions: when to validate, what to keep, how to report a failure"
paths:
  - "**/*.vue"
  - "**/*.tsx"
---

# Forms and errors

1. Validate a field after the person has typed something and left it, empty required fields on submit. The error goes away as soon as the value is right.
2. The submit button is not disabled in advance: a click shows what is wrong and moves focus to the first error. Disable it only while the request runs.
3. After a failed submit everything typed stays, except passwords.
4. Never block paste, passwords and one-time codes included. Accept extra spaces, hyphens and brackets, clean them yourself.
5. An error says what happened and how to fix it, next to its cause. It does not disappear on a timer.
6. Leaving with unsaved changes → ask first.
7. An action that can be undone → do it at once and offer "Undo". "Are you sure?" is only for what cannot be undone.
8. A sticky header or panel does not cover the focused element. Everything done by dragging can also be done with buttons.

Ideas: nextlevelbuilder/ui-ux-pro-max-skill, MIT.
