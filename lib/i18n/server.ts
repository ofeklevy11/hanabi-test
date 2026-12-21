// Server side of the translations: holds the full dictionaries (they never reach the browser from here).
import type { Metadata } from 'next'
import { setRequestStore } from './index'
import { DEFAULT_LOCALE, LOCALES, LOCALE_INFO, OTHER_LOCALES, isOtherLocale, localizeHref, type Dict, type Locale, type OtherLocale } from './config'
import en from './dict/en.json'
import ru from './dict/ru.json'
import ar from './dict/ar.json'
import fr from './dict/fr.json'

export const SITE_URL = 'https://hanabi.co.il'
const DICTS: Record<OtherLocale, Dict> = { en, ru, ar, fr }

export function dictFor(locale: Locale): Dict | null {
  return locale === DEFAULT_LOCALE ? null : DICTS[locale]
}

/** Call first in every [lang] layout and page, so server components render in that language. */
export function setRequestLocale(lang: string): OtherLocale {
  const locale = isOtherLocale(lang) ? lang : 'en'
  setRequestStore(locale, DICTS[locale])
  return locale
}

export function langParams() {
  return OTHER_LOCALES.map((lang) => ({ lang }))
}

function translateDeep(value: any, dict: Dict): any {
  if (typeof value === 'string') return dict[value] || value
  if (Array.isArray(value)) return value.map((v) => translateDeep(v, dict))
  if (value && typeof value === 'object' && !(value instanceof URL)) {
    const out: any = {}
    for (const k of Object.keys(value)) out[k] = translateDeep(value[k], dict)
    return out
  }
  return value
}

/** The language versions of one page, for <link rel="alternate" hreflang>. */
export function languageAlternates(path: string) {
  const languages: Record<string, string> = {}
  for (const l of LOCALES) languages[LOCALE_INFO[l].htmlLang] = SITE_URL + localizeHref(path, l).replace(/\/$/, '')
  languages['x-default'] = SITE_URL + path.replace(/\/$/, '')
  return languages
}

/** Translates a page's Hebrew metadata and points it at its own address. */
export function localizeMetadata(lang: string, path: string, ...sources: (Metadata | undefined)[]): Metadata {
  const locale = setRequestLocale(lang)
  const merged: Metadata = Object.assign({}, ...sources.filter(Boolean))
  const meta: Metadata = translateDeep(merged, DICTS[locale])
  const url = SITE_URL + localizeHref(path, locale)
  meta.alternates = { canonical: url, languages: languageAlternates(path) }
  if (meta.openGraph) meta.openGraph = { ...meta.openGraph, url, locale: LOCALE_INFO[locale].ogLocale }
  return meta
}

/** One text in the given language (for metadata that is put together from parts). */
export function translateText(lang: string, he: string): string {
  return DICTS[setRequestLocale(lang)][he] || he
}
