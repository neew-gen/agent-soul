---
description: "SEO in Next: metadata, languages, sitemap, preview, markup"
paths:
  - "src/app/**"
---

# SEO

- `metadata` or `generateMetadata` in every page, only in Server Components. `metadataBase` is in the root layout and comes from the site address variable.
- Each page: own `title` (up to 60 characters) and `description` (120–160) in every language, one `h1`, `alternates.canonical`,
  `alternates.languages` for all languages plus `x-default`.
- `sitemap.ts` with `alternates.languages`, `robots.ts`. Private and personal pages: `robots: { index: false }`.
- Preview: `opengraph-image.tsx`, 1200×630, one per language; pass a font with Cyrillic. WhatsApp does not show more than about 300 KB: check the size.
- schema.org: `<script type="application/ld+json">` in the page, `<` replaced with `\u003c`. Only what is visible on the page, no invented facts.
- The text for search is in the server HTML. A canvas or a client-only widget is invisible to a crawler: put a heading and a description next to it.
- Check: an e2e reads every page without JavaScript. After publishing: 200 on live pages, 404 on unknown ones, no `noindex` left.
