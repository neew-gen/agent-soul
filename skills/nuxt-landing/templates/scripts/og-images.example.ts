// Draws the link previews for chats and social networks: public/images/og/{locale}.jpg
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { chromium } from '@playwright/test'
import en from '../i18n/locales/en.ts'
import ru from '../i18n/locales/ru.ts'

const ORIGIN = 'http://og.local'
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}

// Replace the markup and the text keys with the first screen of your site
const createHtml = (locale: string, texts: typeof en) => `<!doctype html>
<html lang="${locale}">
<head>
<link rel="stylesheet" href="/fonts.css">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { display: flex; flex-direction: column; justify-content: space-between; width: 1200px; height: 630px; padding: 72px;
    background: __THEME_COLOR__; color: #fff; font-family: sans-serif; }
  h1 { font-size: 80px; line-height: 1; }
</style>
</head>
<body>
  <p>__SITE_NAME__</p>
  <h1>${texts.hero.title}</h1>
</body>
</html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.route(`${ORIGIN}/**`, async (route) => {
  const path = new URL(route.request().url()).pathname
  if (path === '/') return route.fulfill({ body: '', contentType: 'text/html' })
  const file = path === '/fonts.css' ? 'app/assets/css/fonts.css' : join('public', path)
  await route.fulfill({ body: await readFile(file), contentType: TYPES[extname(file)] })
})
for (const [locale, texts] of Object.entries({ en, ru })) {
  await page.goto(`${ORIGIN}/`)
  await page.setContent(createHtml(locale, texts), { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  // WhatsApp drops previews heavier than about 300 KB
  await page.screenshot({ path: `public/images/og/${locale}.jpg`, quality: 88 })
}
await browser.close()
