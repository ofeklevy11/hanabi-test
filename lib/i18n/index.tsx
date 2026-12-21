// Translation runtime, shared by server and client components.
//
// The Hebrew text in the code is the source of truth: t('טקסט') returns the same text on the Hebrew site,
// and its translation on /en, /ru, /ar and /fr. A text with no translation falls back to Hebrew.
//
// This file must stay free of 'use client': it is loaded once for server components (where the language
// comes from setRequestLocale in lib/i18n/server.ts) and once for client components (where it comes from
// I18nProvider in lib/i18n/provider.tsx).
import * as ReactNS from 'react'
import { DEFAULT_LOCALE, LOCALE_INFO, localizeHref, type Dict, type Locale } from './config'

type Store = { locale: Locale; dict: Dict | null }
type Node = ReactNS.ReactNode
type Var = string | number
export type RichPart = (children: Node) => Node

// Server components have no context and client components have no request cache, so each side has its own source.
const R = ReactNS as any
export const I18nContext: ReactNS.Context<Store> | null =
  typeof R.createContext === 'function' ? R.createContext({ locale: DEFAULT_LOCALE, dict: null }) : null
const requestStore: (() => Store) | null =
  !I18nContext && typeof R.cache === 'function' ? R.cache(() => ({ locale: DEFAULT_LOCALE, dict: null })) : null

// For code that runs in the browser outside React (for example the lead sender).
let browserStore: Store = { locale: DEFAULT_LOCALE, dict: null }
export function setBrowserStore(store: Store) {
  browserStore = store
}

/** Server only: called by the [lang] layout and pages before anything renders. */
export function setRequestStore(locale: Locale, dict: Dict | null) {
  if (!requestStore) return
  const store = requestStore()
  store.locale = locale
  store.dict = dict
}

function fill(text: string, vars: Var[]) {
  return vars.length ? text.replace(/\{(\d+)\}/g, (m, i) => (vars[+i] !== undefined ? String(vars[+i]) : m)) : text
}

// "text <0>inner</0> more <1/> {0}" -> React nodes. Tags map to parts, {n} to values.
function renderRich(text: string, parts: RichPart[], vars: Node[]): Node {
  const tokens = text.split(/(<\d+>|<\/\d+>|<\d+\/>|\{\d+\})/)
  let i = 0
  const walk = (closing: string | null): Node[] => {
    const out: Node[] = []
    while (i < tokens.length) {
      const tok = tokens[i++]
      if (!tok) continue
      let m: RegExpMatchArray | null
      if (closing && tok === closing) return out
      if ((m = tok.match(/^<(\d+)\/>$/))) {
        out.push(<ReactNS.Fragment key={i}>{parts[+m[1]]?.(null)}</ReactNS.Fragment>)
      } else if ((m = tok.match(/^<(\d+)>$/))) {
        const key = i
        const inner = walk(`</${m[1]}>`)
        out.push(<ReactNS.Fragment key={key}>{parts[+m[1]] ? parts[+m[1]](inner) : inner}</ReactNS.Fragment>)
      } else if ((m = tok.match(/^\{(\d+)\}$/))) {
        out.push(<ReactNS.Fragment key={i}>{vars[+m[1]]}</ReactNS.Fragment>)
      } else if (!/^<\/\d+>$/.test(tok)) {
        out.push(tok)
      }
    }
    return out
  }
  return walk(null)
}

const HREF_KEYS = new Set(['href', 'ctaHref', 'link'])

function makeT(store: Store) {
  const { locale, dict } = store
  const tr = (he: string) => (dict && dict[he]) || he

  /** Translates a text. Values replace {0}, {1}… */
  const t = (he: string, ...vars: Var[]) => fill(tr(he), vars)

  /** Translates a text that has inline elements: <0>…</0> wraps, <1/> stands alone, {0} is a value. */
  t.rich = (he: string, parts: RichPart[] = [], vars: Node[] = []) => renderRich(tr(he), parts, vars)

  /** The same internal link, in the current language. */
  t.href = (href: string) => localizeHref(href, locale)

  /** Translates every text inside a list or object (and its internal links). Hebrew gets the original back. */
  const cache = new WeakMap<object, unknown>()
  const deep = (value: any, key?: string): any => {
    if (typeof value === 'string') return key && HREF_KEYS.has(key) ? localizeHref(value, locale) : tr(value)
    if (!value || typeof value !== 'object' || ReactNS.isValidElement(value)) return value
    if (cache.has(value)) return cache.get(value)
    let out: any
    if (Array.isArray(value)) out = value.map((v) => deep(v, key))
    else {
      out = {}
      for (const k of Object.keys(value)) out[k] = deep(value[k], k)
    }
    cache.set(value, out)
    return out
  }
  t.data = <T,>(value: T): T => (locale === DEFAULT_LOCALE ? value : deep(value))

  t.locale = locale
  t.dir = LOCALE_INFO[locale].dir
  return t
}

export type T = ReturnType<typeof makeT>

const made = new WeakMap<Store, T>()
function tFor(store: Store): T {
  let t = made.get(store)
  if (!t) made.set(store, (t = makeT(store)))
  return t
}

/** The translator for the current language. Works in server and client components. */
export function useT(): T {
  // The branch never changes within one bundle (server or client), so the hook order is stable.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  if (I18nContext) return tFor(R.useContext(I18nContext))
  if (requestStore) return tFor(requestStore())
  return tFor(browserStore)
}

/** The translator for browser code that runs outside React. */
export function browserT(): T {
  return tFor(browserStore)
}
