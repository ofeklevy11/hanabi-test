/* eslint-disable @next/next/no-head-element, @next/next/no-page-custom-font -- this component is the root layout's document */
import '@/app/globals.css'
import AccessibilityWidget from '@/components/AccessibilityWidget'
import FacebookPixel from '@/components/FacebookPixel'
import FloatingCTA from '@/components/FloatingCTA'
import { useT } from '@/lib/i18n'
import { LOCALE_INFO, type Locale } from '@/lib/i18n/config'

// Fonts for the scripts Heebo does not cover. Roboto shares Heebo's Latin design, so Russian keeps the same look.
const EXTRA_FONT: Partial<Record<Locale, string>> = {
  ru: 'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700;900&display=swap',
  ar: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700;800&display=swap',
}

const PassThrough = ({ children }: { children: React.ReactNode }) => <>{children}</>

// The whole document, shared by the Hebrew site and every translated one.
// `Texts` wraps the page with the translated texts for client components (the Hebrew site needs none).
export default function SiteDocument({
  locale,
  Texts = PassThrough,
  children,
}: {
  locale: Locale
  Texts?: React.ComponentType<{ children: React.ReactNode }>
  children: React.ReactNode
}) {
  const t = useT()
  const info = LOCALE_INFO[locale]
  const inLanguage = locale === 'he' ? 'he-IL' : info.htmlLang
  return (
    <html lang={info.htmlLang} dir={info.dir}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap" />
        {EXTRA_FONT[locale] && <link rel="stylesheet" href={EXTRA_FONT[locale]} />}
      </head>
      <body>
        {/* Organization facts for search engines and AI assistants. Keep in sync with the visible contact details and team page.
            Only facts that appear on the site; no specialties, ratings or numbers that are pending verification. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': 'https://hanabi.co.il/#website',
                  url: 'https://hanabi.co.il',
                  name: 'HANA BI',
                  alternateName: ['HANABI', t('הנה בי')],
                  inLanguage,
                  publisher: { '@id': 'https://hanabi.co.il/#clinic' },
                },
                {
                  '@type': ['MedicalClinic', 'MedicalBusiness'],
                  '@id': 'https://hanabi.co.il/#clinic',
                  name: 'HANA BI',
                  alternateName: t('HANA BI - אסתטיקה ביולוגית מתקדמת'),
                  url: 'https://hanabi.co.il',
                  // logo: add only when the official logo file is supplied (no interim icon presented as the logo).
                  image: 'https://hanabi.co.il/files/hero/hero-poster.jpg',
                  description: t('מרפאה להשתלות שיער לגברים ולנשים בטכניקה היברידית (FUE + DHI), השתלות גבות, ריסים וזקן, וטיפולי iPRF, בראשון לציון.'),
                  availableService: [
                    { '@type': 'MedicalProcedure', '@id': 'https://hanabi.co.il/hair-transplant#procedure', name: t('השתלת שיער לגברים ולנשים בטכניקה היברידית (FUE + DHI)'), url: 'https://hanabi.co.il/hair-transplant' },
                    { '@type': 'MedicalProcedure', '@id': 'https://hanabi.co.il/eyebrows#procedure', name: t('השתלת גבות'), url: 'https://hanabi.co.il/eyebrows' },
                    { '@type': 'MedicalProcedure', '@id': 'https://hanabi.co.il/eyelashes#procedure', name: t('השתלת ריסים'), url: 'https://hanabi.co.il/eyelashes' },
                    { '@type': 'MedicalProcedure', '@id': 'https://hanabi.co.il/iprf#procedure', name: t('טיפול iPRF'), url: 'https://hanabi.co.il/iprf' },
                    { '@type': 'MedicalProcedure', name: t('השתלת זקן'), url: 'https://hanabi.co.il/' },
                  ],
                  email: 'info@hanabi.co.il',
                  telephone: '+972-58-506-5359',
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: t('רחוב פאול גרונינגר 4'),
                    addressLocality: t('ראשון לציון'),
                    addressCountry: 'IL',
                  },
                  areaServed: { '@type': 'Country', name: 'Israel' },
                  sameAs: ['https://www.instagram.com/hana.bi_israel'],
                  employee: [
                    { '@type': 'Physician', '@id': 'https://hanabi.co.il/team#dr-moamen-mansour', name: t('ד"ר מואמן מנצור'), jobTitle: t('רופא מורשה'), url: 'https://hanabi.co.il/team' },
                    { '@type': 'Physician', '@id': 'https://hanabi.co.il/team#dr-sherihan-frej', name: t('ד"ר שריהאן פריג\''), jobTitle: t('רופאה מורשית'), url: 'https://hanabi.co.il/team' },
                  ],
                  knowsAbout: [
                    t('השתלת שיער בטכניקה היברידית FUE ו-DHI'),
                    t('לקיחת זקיקים תחת הגדלה'),
                    t('שימור זקיקים בכלי מבוקר טמפרטורה מחוץ לקרקפת'),
                    t('השתלת גבות ביחידות של שערה אחת'),
                    t('השתלת ריסים'),
                    t('השתלת זקן'),
                    t('טיפול iPRF'),
                  ],
                  inLanguage,
                },
              ],
            }).replace(/</g, String.fromCharCode(92) + 'u003c'),
          }}
        />
        <FacebookPixel />
        <Texts>
          {children}
          <FloatingCTA />
          <AccessibilityWidget />
        </Texts>
      </body>
    </html>
  )
}

