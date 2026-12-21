import type { MetadataRoute } from 'next'
import { articles, SITE_URL } from '@/lib/articles'
import { OTHER_LOCALES, localizeHref } from '@/lib/i18n/config'

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/eyebrows`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/hair-transplant`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/eyelashes`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/iprf`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/articles`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/team`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/technology`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/medical-references`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/editorial-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/accessibility`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ]
  const posts: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${SITE_URL}/articles/${a.slug}`,
    lastModified: a.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.7,
  }))
  const hebrew = [...pages, ...posts]
  // The same pages in every other language, after the Hebrew ones.
  const translated: MetadataRoute.Sitemap = OTHER_LOCALES.flatMap((locale) =>
    hebrew.map((entry) => ({ ...entry, url: SITE_URL + localizeHref(entry.url.slice(SITE_URL.length) || '/', locale) })),
  )
  return [...hebrew, ...translated]
}
