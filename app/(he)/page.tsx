import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import WhyAsia from '@/components/WhyAsia'
import Treatments from '@/components/Treatments'
import AppointmentForm from '@/components/AppointmentForm'
import Footer from '@/components/Footer'
import HomeServices from '@/components/HomeServices'
import RelatedArticles from '@/components/RelatedArticles'
import { useT } from '@/lib/i18n'

// Home page metadata, defined on the home page itself (the root layout keeps the site default). Pending approval.
export const metadata: Metadata = {
  title: 'HANA BI | מרפאה להשתלות שיער, גבות, זקן וריסים בישראל',
  description:
    'מרפאת HANA BI בראשון לציון. מידע רפואי על השתלות שיער, גבות, זקן וריסים וטיפולי iPRF, הערכה ממוחשבת ומעקב רפואי.',
  alternates: { canonical: 'https://hanabi.co.il' },
  other: { 'business-profile-verification': 'YlK_Txlau6LwKXUrdbfhjw9bZDaaBi3f_Ugy2i2fUxw' },
  openGraph: {
    title: 'HANA BI | מרפאה להשתלות שיער, גבות, זקן וריסים בישראל',
    description:
      'מרפאת HANA BI בראשון לציון. מידע רפואי על השתלות שיער, גבות, זקן וריסים וטיפולי iPRF, הערכה ממוחשבת ומעקב רפואי.',
    url: 'https://hanabi.co.il',
    locale: 'he_IL',
    type: 'website',
    images: [{ url: 'https://hanabi.co.il/files/hero/hero-poster.jpg' }],
  },
}

export default function Home() {
  const t = useT()
  return (
    <main className="min-h-screen">
      <Navbar />
      <Hero />
      <WhyAsia />
      <Treatments />
      <HomeServices />
      <RelatedArticles page="/" title={t('מאמרים מומלצים')} />
      <AppointmentForm />
      <Footer />
    </main>
  )
}

