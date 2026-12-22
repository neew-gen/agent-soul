export const LOCALE_COOKIE = 'site-locale'

// Runs before the first paint: the static "/" is in the default language, choosing another one in Vue would break hydration
// Visitors who come from a page of this site have already chosen the language, so they are left alone
export const createLocaleRedirectScript = (prefixedLocales: string[]) => `{
  const saved = document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=(\\w+)/)?.[1]
  const locale = saved ?? navigator.language.slice(0, 2).toLowerCase()
  const isFromThisSite = document.referrer.startsWith(location.origin + '/')
  if (!isFromThisSite && ${JSON.stringify(prefixedLocales)}.includes(locale)) {
    location.replace('/' + locale + location.search + location.hash)
  }
}`
