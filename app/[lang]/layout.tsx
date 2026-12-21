import type { Metadata } from 'next'
import dynamic from 'next/dynamic'
import SiteDocument from '@/components/SiteDocument'
import { metadata as hebrewMetadata } from '@/app/(he)/layout'
import { langParams, localizeMetadata, setRequestLocale } from '@/lib/i18n/server'
import type { OtherLocale } from '@/lib/i18n/config'

// The translated sites: /en, /ru, /ar, /fr. Each page here renders the Hebrew page's own component in that language.
export const dynamicParams = false
export const generateStaticParams = langParams

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  return localizeMetadata(params.lang, '/', hebrewMetadata)
}

// One bundle of texts per language, so a visitor downloads only the language being read.
const TEXTS: Record<OtherLocale, React.ComponentType<{ children: React.ReactNode }>> = {
  en: dynamic(() => import('@/lib/i18n/providers/en')),
  ru: dynamic(() => import('@/lib/i18n/providers/ru')),
  ar: dynamic(() => import('@/lib/i18n/providers/ar')),
  fr: dynamic(() => import('@/lib/i18n/providers/fr')),
}

export default function LangLayout({ children, params }: { children: React.ReactNode; params: { lang: string } }) {
  const locale = setRequestLocale(params.lang)
  return (
    <SiteDocument locale={locale} Texts={TEXTS[locale]}>
      {children}
    </SiteDocument>
  )
}
