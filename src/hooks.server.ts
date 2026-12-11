import type { Handle } from '@sveltejs/kit/hooks'
import { locales } from '#lib/i18n/index.js'

// The locale cookie if it's one we have, otherwise the first match in Accept-Language, otherwise 'de'
const pickLocale = (cookie: string | undefined, acceptLanguage: string | null) => {
  if (cookie && locales.includes(cookie)) return cookie

  const browserLocales = acceptLanguage?.split(',').map((l) => l.split(';')[0]) ?? []
  for (const browserLocale of browserLocales) {
    for (const availableLocale of locales) {
      if (browserLocale.includes(availableLocale)) return availableLocale
    }
  }

  return 'de'
}

// Picked here rather than in the layout load, so the page's <html lang> can be set from it
export const handle: Handle = async ({ event, resolve }) => {
  const locale = pickLocale(
    event.cookies.get('locale'),
    event.request.headers.get('accept-language'),
  )
  event.cookies.set('locale', locale, { path: '/', httpOnly: false })
  event.locals.locale = locale

  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%lang%', locale),
  })
}
