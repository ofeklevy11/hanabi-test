// Renders the Hebrew article page's own component in the language of the address (see app/[lang]/layout.tsx).
import type { Metadata } from 'next'
import Page, { generateMetadata as hebrewMetadata } from '@/app/(he)/articles/[slug]/page'
import { articles, getArticle } from '@/lib/articles'
import { localizeMetadata, setRequestLocale, translateText } from '@/lib/i18n/server'

type Params = { lang: string; slug: string }

export const dynamicParams = false

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }))
}

export function generateMetadata({ params }: { params: Params }): Metadata {
  const a = getArticle(params.slug)
  if (!a) return {}
  const title = `${translateText(params.lang, a.title)} | HANA BI`
  const base = hebrewMetadata({ params })
  return localizeMetadata(params.lang, `/articles/${a.slug}`, base, { title, openGraph: { ...base.openGraph, title } })
}

export default function LangArticlePage({ params }: { params: Params }) {
  setRequestLocale(params.lang)
  return <Page params={params} />
}
