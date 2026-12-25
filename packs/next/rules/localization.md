---
description: "Languages in Next: address, dictionaries, choice of the language"
paths:
  - "src/app/**"
  - "src/**/dictionaries/**"
  - "proxy.ts"
  - "src/proxy.ts"
---

# Localization

- Every language has its own address: all pages are under `app/[lang]/`, the root layout is there too and sets `<html lang>`.
  `generateStaticParams` lists the languages, an unknown one → `notFound()`.
- Texts: a dictionary per language, the second one typed as `typeof` the first: a missing translation fails the type check.
  No text for the visitor in markup, `aria-label` and meta included.
- A Server Component loads the dictionary and passes a client component only its part.
- Two or three languages without complex plurals need no library: `Intl` formats numbers and dates. More → `next-intl`.
- Language at `/`: saved choice → browser language → default, in `proxy.ts`. A prefixed address always shows its own language.
- Only a manual choice goes to the cookie. The switch is a link to the same page in the other language.
- Check every new text in all languages: the length differs.
