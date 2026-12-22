import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/test-utils/module', '@nuxtjs/i18n', '@nuxtjs/seo'],

  devtools: { enabled: true },

  app: {
    head: {
      meta: [
        { name: 'theme-color', content: '__THEME_COLOR__' },
        { name: 'format-detection', content: 'telephone=no, date=no, email=no, address=no' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/images/touch-icon.png' },
      ],
    },
  },

  // Pixel-perfect path: self-hosted fonts in fonts.css. Normal path: drop fonts.css and add @nuxt/fonts
  css: ['~/assets/css/fonts.css', '~/assets/css/main.css'],

  site: { name: '__SITE_NAME__' },

  devServer: { port: __DEV_PORT__ },

  // Pages have no server data, so payload files would be empty extra requests
  experimental: { payloadExtraction: false },

  // GitHub Pages redirects /ru to /ru/ for ru/index.html, but serves ru.html as is
  nitro: { prerender: { autoSubfolderIndex: false } },

  compatibilityDate: '2026-12-01',

  vite: { plugins: [tailwindcss()] },

  typescript: { strict: true },

  eslint: { config: { stylistic: false } },

  i18n: {
    baseUrl: process.env.NUXT_SITE_URL,
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.ts' },
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.ts' },
    ],
    detectBrowserLanguage: false,
    experimental: { typedOptionsAndMessages: 'default' },
  },

  skewProtection: false,

  // Previews are drawn by scripts/og-images.ts with the site fonts, which this module cannot load without @nuxt/fonts
  ogImage: { enabled: false },
})
