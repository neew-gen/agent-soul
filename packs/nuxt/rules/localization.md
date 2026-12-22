---
description: "Site texts: only through t(), all languages together, how the language is chosen"
paths:
  - "app/**/*.vue"
  - "i18n/**"
---

# Localization

- Text for the visitor: only `t('…')` from `useI18n()` or `<i18n-t>`. Exception: brand names, nicknames, addresses.
- Texts: `i18n/locales/en.ts` plus a file per language typed as `typeof en`: a missing translation fails `npm run typecheck`.
- The characters `@ { } | $` in a text break vue-i18n: keep nicknames and addresses out of translations.
- In languages with short prepositions, put a non-breaking space after them: `\u00a0`.
- Language at `/`: saved choice → first browser language → default language. `/ru` and other prefixes always show their own language.
- Only a manual choice goes to the cookie. Blocked cookies break neither the choice nor the page.
- Check every new text in all languages: the length differs.
