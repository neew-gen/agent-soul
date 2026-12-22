---
description: "SEO of every page: address, meta, markup, preview image, check"
paths:
  - "app/pages/**"
  - "app/app.vue"
  - "i18n/**"
  - "nuxt.config.ts"
---

# SEO

- Every language has its own address: `/` is the default language, others have a prefix (`/ru`). The language is chosen automatically only at `/` and before the first paint (`utils/locale.ts`).
- New page: `useSeoMeta` with its own `title` and `description` in all languages, a preview, one `h1`, schema.org markup.
- Chat preview: 1200×630, JPEG up to 300 KB (WhatsApp does not show a larger one), one per language.
  With `@nuxt/fonts` use `defineOgImage`. Without it `nuxt-og-image` does not see the site fonts: turn it off and draw
  a JPEG with `npm run og-images` into `public/images/og/{locale}.jpg`. Changed the first screen → draw it again.
- `title` up to 60 characters, `description` 120–160. Write what a person types into search, not a list of keywords.
- Modules create canonical, hreflang, the sitemap and robots.txt. Do not duplicate them by hand.
- Site address: `NUXT_SITE_URL`. A production build without it is useless.
- No invented facts in meta and schema.org.
- Check: `test/e2e/seo.spec.ts` reads the page without JavaScript. Add a new page there.

After publishing or changing addresses, on the live site:

- every page answers 200 and is not closed by `noindex` or robots.txt; an unknown address answers 404, not an empty 200
- a changed address has a 301 to the new one, without chains; the sitemap has only live canonical addresses
- schema.org matches what is visible on the page and passes the Rich Results Test
- Search Console: indexing, page experience, queries. It opens under the owner's account: ask for the numbers
- answers with AI in Google need no special markup and no `llms.txt`: the same indexing and useful text

More about the modules: the `nuxtjs-seo` skill.
