import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoList, InfoPage, InfoSection, pageLd } from '@/components/InfoPage'
import { SITE_URL } from '@/lib/articles'
import { useT } from '@/lib/i18n'

const url = `${SITE_URL}/about`
const title = 'אודות HANA BI | מרפאה להשתלות שיער, גבות, זקן וריסים'
const description =
  'HANA BI היא מרפאה בראשון לציון להשתלות שיער, גבות, זקן וריסים ולטיפולי iPRF: איך מתנהל התהליך, מי הצוות הרפואי ואיך נכתב המידע באתר.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'he_IL', type: 'website' },
}

export default function AboutPage() {
  const t = useT()
  return (
    <InfoPage
      eyebrow={t('אודות')}
      title={t('על HANA BI')}
      intro={t('HANA BI היא מרפאה להשתלות שיער, גבות, זקן וריסים ולטיפולי iPRF, ברחוב פאול גרונינגר 4 בראשון לציון. העבודה מתמקדת בתכנון אישי של צפיפות ופיזור שנראים טבעיים, ובמעקב רפואי אחרי ההליך.')}
      jsonLd={[pageLd(SITE_URL + t.href('/about'), t('על HANA BI'), 'AboutPage', t.locale)]}
    >
      <InfoSection title={t('הטיפולים במרפאה')}>
        <InfoList
          items={[
            <>{t.rich('<0>השתלת שיער</0> לגברים ולנשים, בטכניקה המשלבת FUE ו-DHI.', [(c) => <Link href={t.href('/hair-transplant')} className="font-bold text-deep-red hover:underline">{c}</Link>])}</>,
            <>{t.rich('<0>השתלת גבות</0> בזקיקים בודדים.', [(c) => <Link href={t.href('/eyebrows')} className="font-bold text-deep-red hover:underline">{c}</Link>])}</>,
            <>{t('השתלת זקן.')}</>,
            <><Link href={t.href('/eyelashes')} className="font-bold text-deep-red hover:underline">{t('השתלת ריסים')}</Link>.</>,
            <>{t.rich('<0>טיפולי iPRF</0> לשיער ולעור.', [(c) => <Link href={t.href('/iprf')} className="font-bold text-deep-red hover:underline">{c}</Link>])}</>,
          ]}
        />
      </InfoSection>

      <InfoSection title={t('איך מתנהל התהליך')}>
        <InfoList
          items={[
            <>{t.rich('<0>אבחון:</0> בדיקה של הקרקפת, אזור התורם ומבנה הפנים, בעזרת מדידה דיגיטלית. ההתאמה לטיפול נקבעת על ידי הרופא.', [(c) => <strong>{c}</strong>])}</>,
            <>{t.rich('<0>תוכנית אישית:</0> הצפיפות, הזוויות וקו השיער מתוכננים לפי המטרה ולפי מה שאזור התורם מאפשר.', [(c) => <strong>{c}</strong>])}</>,
            <>{t.rich('<0>ההליך:</0> לקיחת הזקיקים, שימורם עד ההשתלה והשתלתם.', [(c) => <strong>{c}</strong>])}</>,
            <>{t.rich('<0>מעקב:</0> ביקורת סביב היום העשירי, בחודש השלישי ובהערכת התוצאה. התוצאה הסופית של השתלת שיער נראית בדרך כלל לאחר כשנה.', [(c) => <strong>{c}</strong>])}</>,
          ]}
        />
      </InfoSection>

      <InfoSection title={t('הצוות הרפואי')}>
        <p>
          {t.rich('ההליכים במרפאה מבוצעים על ידי רופאים מורשים. פרטים על הרופאים, הכשרתם ותחומי העבודה שלהם מופיעים ב<0>עמוד הצוות הרפואי</0>', [(c) => <Link href={t.href('/team')} className="font-bold text-deep-red hover:underline">{c}</Link>])}.
        </p>
      </InfoSection>

      <InfoSection title={t('הטכנולוגיה')}>
        <p>
          {t.rich('המערכות שבהן משתמשים במרפאה למדידה, לתכנון ולשימור הזקיקים, מה הן עושות ומה המגבלות שלהן, מפורטות ב<0>עמוד הטכנולוגיה</0>', [(c) => <Link href={t.href('/technology')} className="font-bold text-deep-red hover:underline">{c}</Link>])}.
        </p>
      </InfoSection>

      <InfoSection title={t('המידע באתר')}>
        <p>
          {t.rich('מאמרי האתר מבוססים על ספרות רפואית ועל מקורות רשמיים, עם הפניה למקור בכל טענה רפואית. נתונים פנימיים של המרפאה מסומנים ככאלה, בנפרד מהספרות. פרטים ב<0>מדיניות התוכן</0> וב<1>רשימת המקורות הרפואיים</1>', [(c) => <Link href={t.href('/editorial-policy')} className="font-bold text-deep-red hover:underline">{c}</Link>, (c) => <Link href={t.href('/medical-references')} className="font-bold text-deep-red hover:underline">{c}</Link>])}.
        </p>
      </InfoSection>

      <InfoSection title={t('יצירת קשר')}>
        <p>
          {t.rich('רחוב פאול גרונינגר 4, ראשון לציון · טלפון <0>058-506-5359</0> · דוא"ל', [(c) => <a href="tel:+972585065359" className="font-bold text-deep-red hover:underline" dir="ltr">{c}</a>])}{' '}
          <a href="mailto:info@hanabi.co.il" className="font-bold text-deep-red hover:underline">info@hanabi.co.il</a>
        </p>
      </InfoSection>
    </InfoPage>
  )
}
