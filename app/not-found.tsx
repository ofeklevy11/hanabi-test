import NotFoundError from 'next/dist/client/components/not-found-error'
import SiteDocument from '@/components/SiteDocument'
import { metadata as hebrewMetadata } from '@/app/(he)/layout'

export const metadata = hebrewMetadata

// "Page not found", as it was before the site was split into languages: the standard message inside the Hebrew page frame.
export default function NotFound() {
  return (
    <SiteDocument locale="he">
      <NotFoundError />
    </SiteDocument>
  )
}
