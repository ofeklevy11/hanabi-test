// Generated wrapper: renders the Hebrew page's own component in the language of the address (see app/[lang]/layout.tsx).
import type { Metadata } from 'next'
import Page, { metadata as pageMetadata } from '@/app/(he)/medical-references/page'
import { localizeMetadata, setRequestLocale } from '@/lib/i18n/server'

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  return localizeMetadata(params.lang, '/medical-references', pageMetadata)
}

export default function LangPage({ params }: { params: { lang: string } }) {
  setRequestLocale(params.lang)
  return <Page />
}
