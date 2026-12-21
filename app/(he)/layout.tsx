import type { Metadata } from 'next'
import SiteDocument from '@/components/SiteDocument'

export const metadata: Metadata = {
  metadataBase: new URL('https://hanabi.co.il'),
  title: 'HANA BI - אסתטיקה ביולוגית מתקדמת',
  description: 'להיות את. הגרסה הבריאה ביותר. אסתטיקה ביולוגית מתקדמת המבוססת על המשאבים הטבעיים של גופך.',
}

// The Hebrew site: the main language, served from the root of the domain.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument locale="he">{children}</SiteDocument>
}
