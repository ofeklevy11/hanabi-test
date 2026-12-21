// Languages of the site. Hebrew is the main language and lives at the root (/), exactly as before.
// Every other language lives under its own prefix: /en, /ru, /ar, /fr.
export const DEFAULT_LOCALE = 'he'
export const OTHER_LOCALES = ['en', 'ru', 'ar', 'fr'] as const
export const LOCALES = ['he', ...OTHER_LOCALES] as const

export type Locale = (typeof LOCALES)[number]
export type OtherLocale = (typeof OTHER_LOCALES)[number]
export type Dict = Record<string, string>

export const LOCALE_INFO: Record<Locale, { name: string; short: string; dir: 'rtl' | 'ltr'; htmlLang: string; ogLocale: string }> = {
  he: { name: 'עברית', short: 'עב', dir: 'rtl', htmlLang: 'he', ogLocale: 'he_IL' },
  en: { name: 'English', short: 'EN', dir: 'ltr', htmlLang: 'en', ogLocale: 'en_US' },
  ru: { name: 'Русский', short: 'RU', dir: 'ltr', htmlLang: 'ru', ogLocale: 'ru_RU' },
  ar: { name: 'العربية', short: 'ع', dir: 'rtl', htmlLang: 'ar', ogLocale: 'ar_IL' },
  fr: { name: 'Français', short: 'FR', dir: 'ltr', htmlLang: 'fr', ogLocale: 'fr_FR' },
}

// The Hebrew name of each language, added to a lead that arrives from a translated page
// so the clinic knows which language the visitor was reading.
export const LOCALE_NAME_HE: Record<OtherLocale, string> = { en: 'אנגלית', ru: 'רוסית', ar: 'ערבית', fr: 'צרפתית' }

export function isOtherLocale(value: string): value is OtherLocale {
  return (OTHER_LOCALES as readonly string[]).includes(value)
}

// Sections that exist in Hebrew only (none at the moment). A link to one of them from a translated
// page leads to the Hebrew page instead of a missing one.
export const HEBREW_ONLY_PREFIXES: string[] = []

const NOT_A_PAGE = /^\/(files|assets|_next)\b|\.[a-z0-9]{2,5}($|[?#])/i

/** Turns an internal link ("/team", "/#treatments") into the same page in the given language. */
export function localizeHref(href: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return href
  if (!href.startsWith('/') || href.startsWith('//') || NOT_A_PAGE.test(href)) return href
  const first = href.split(/[/?#]/)[1]
  if (first && isOtherLocale(first)) return href
  if (HEBREW_ONLY_PREFIXES.some((p) => href === p || href.startsWith(p + '/') || href.startsWith(p + '#'))) return href
  const m = href.match(/^\/([?#].*)?$/)
  if (m) return `/${locale}${m[1] ?? ''}`
  return `/${locale}${href}`
}

/** Splits a path into its language and the Hebrew (root) path it mirrors. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const first = pathname.split('/')[1] ?? ''
  if (isOtherLocale(first)) {
    const rest = pathname.slice(first.length + 1)
    return { locale: first, path: rest === '' ? '/' : rest }
  }
  return { locale: DEFAULT_LOCALE, path: pathname || '/' }
}
