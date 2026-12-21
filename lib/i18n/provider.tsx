'use client'

import { useMemo } from 'react'
import { I18nContext, setBrowserStore } from './index'
import type { Dict, Locale } from './config'

// Gives client components the language of the page and its texts.
export default function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const store = useMemo(() => ({ locale, dict }), [locale, dict])
  if (typeof window !== 'undefined') setBrowserStore(store)
  const Ctx = I18nContext!
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
