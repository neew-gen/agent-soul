# Pitfalls

## Build and hosting

- GitHub Pages serves `/ru/index.html` with a redirect `/ru → /ru/`. The cure: `nitro.prerender.autoSubfolderIndex: false`
  (files `ru.html`).
- `experimental.payloadExtraction: false`: without server data, payload files are only extra requests.
- The site address is `NUXT_SITE_URL` at build time; without it canonical, sitemap and previews point to localhost.
  In the SEO test check that canonical is absolute, `https://` and not localhost.

## Language and theme before the first paint

- The static `/` is built in the default language. Choosing the language in Vue breaks hydration.
  A script in `<head>` (`locale.ts`) does `location.replace` before the first paint: cookie → browser language; it leaves a visit from
  the same site (referrer) alone, otherwise a manual choice of English is undone in a Russian browser.
- The theme is the same: a script in `<head>` sets the attribute on `<html>`, Vue only reads it.
- Cookies may be blocked: choosing the language and theme must work without them (there is an e2e).
- `detectBrowserLanguage: false` in i18n: our script does the detection.

## Chat previews

- WhatsApp does not show an image over ~300 KB → JPEG 1200×630, quality ~88 (~100 KB). A PNG comes out at 500+ KB.
- `nuxt-og-image` draws with its own fonts; without `@nuxt/fonts` Cyrillic and Latin with diacritics come out in a fallback
  font or as boxes. Then use your own generator on Playwright (`og-images.example.ts`): site files are served through
  `page.route`, the page is captured at 1200×630.
- `ogImage: { enabled: false }` + `useSeoMeta({ ogImage: { url, width, height, type, alt }, twitterCard: 'summary_large_image' })`.
- Telegram caches previews: refresh a link through @WebpageBot.

## Tests

- Screenshots differ between macOS and Linux and between arm64 and amd64 → references are taken only in Docker
  `mcr.microsoft.com/playwright:v<version>-noble --platform linux/amd64` (`visual.sh`), node_modules in a separate
  volume. In CI, natively in the same image.
- In amd64 emulation on a Mac, heavy parallel runs (other projects in Docker) give timeouts and "Target crashed"
  without a difference in frames → run again with `--workers 2`, do not update the reference.
- Firefox in the GitHub container does not start as root with their HOME → `HOME: /root` in the step.
- Headless WebKit on Linux rarely draws frames: a test that collects values by `requestAnimationFrame` gets 2–3
  points instead of dozens. Also take the value after every step of the action.
- Safari does not focus a button on a mouse click → check focus from the keyboard.
- `mouse.wheel` does not work in mobile WebKit → `window.scrollTo`.
- A hover effect with `translateY` moves the element: move the mouse away before measuring a position.
- Before clicking client behaviour wait for hydration:
  `page.waitForFunction(() => '__vue_app__' in (document.getElementById('__nuxt') ?? {}))`.
- Every e2e collects console warnings (hydration), and there must be none.
- A new test must fail on broken code. A test that scrolls or moves things itself and so
  "repairs" the bug catches nothing.

## UI techniques that proved themselves

- Mobile menu: `popover` + `popovertarget`: works without JS, Esc and focus come free; close it on a route change
  (`watch(route.path)`), `body:has(#menu:popover-open){overflow:hidden}`.
- A floating button that "flows" into the footer: FLIP through WAAPI, ResizeObserver on the body and the slot,
  `prefers-reduced-motion`. Changing the theme changes the page height → keep the distance to the bottom until the visitor
  scrolls.
- Dragging: `pointer capture`, `lostpointercapture` = release, the right button does not start a drag, reset positions
  in px when the breakpoint changes.
- A modal view: a Tab trap, Esc returns focus, remove `overflow` from the body on unmount too.
- Colors only as `@theme` tokens; the second theme overrides tokens in `html[data-…]`.
