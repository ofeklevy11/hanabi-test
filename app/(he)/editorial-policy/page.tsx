import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoList, InfoPage, InfoSection, pageLd } from '@/components/InfoPage'
import { SITE_URL } from '@/lib/articles'
import { useT } from '@/lib/i18n'

const url = `${SITE_URL}/editorial-policy`
const title = 'מדיניות התוכן | HANA BI'
const description =
  'איך נכתב המידע הרפואי באתר HANA BI: איך נבחרים ונבדקים המקורות, איך מבחינים בין ספרות רפואית לנתוני המרפאה, מה מצב הביקורת הרפואית ואיך מדווחים על טעות.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'he_IL', type: 'website' },
}

// Describes only processes that are in place today. Anything planned is stated as not yet in place.
export default function EditorialPolicyPage() {
  const t = useT()
  return (
    <InfoPage
      eyebrow={t('מדיניות התוכן')}
      title={t('איך נכתב המידע באתר')}
      intro={t('מאמרי האתר נועדו להסביר את ההליכים, החלופות, הסיכונים והמגבלות, ולעזור לשאול את השאלות הנכונות לפני החלטה. הם אינם מחליפים ייעוץ רפואי אישי.')}
      jsonLd={[pageLd(SITE_URL + t.href('/editorial-policy'), t('מדיניות התוכן של HANA BI'), 'WebPage', t.locale)]}
    >
      <InfoSection title={t('מי כותב')}>
        <p>{t('המאמרים נכתבים על ידי צוות HANA BI. שם הכותב, תאריך הפרסום ותאריך העדכון האחרון מופיעים בראש כל מאמר.')}</p>
      </InfoSection>

      <InfoSection title={t('איך נבחרים מקורות')}>
        <p>{t('לטענות רפואיות אנחנו מסתמכים, לפי סדר עדיפות, על:')}</p>
        <InfoList
          items={[
            t('גופי בריאות רשמיים ואיגודים מקצועיים, כמו NHS, האיגוד האמריקאי לדרמטולוגיה, האיגוד האמריקאי לרפואת עיניים וארגון הבריאות העולמי.'),
            t('הנחיות קליניות, הסכמות מומחים וסקירות שיטתיות.'),
            t('מחקרים קליניים שפורסמו בכתבי עת עם ביקורת עמיתים.'),
            t('מחקרי מעבדה, עם ציון מפורש שהם אינם מוכיחים תוצאה אצל מטופלים.'),
          ]}
        />
        <p>{t('טענות שיווקיות של יצרנים, תוצאות של מרפאות אחרות, פורומים ורשתות חברתיות אינם משמשים ראיה לטענה רפואית. כשמאמר מתאר מה יצרן אומר על מוצר שלו, הדבר מצוין במפורש.')}</p>
      </InfoSection>

      <InfoSection title={t('איך נבדקים המקורות')}>
        <InfoList
          items={[
            t('כל מקור נבדק שהוא קיים, ושהכותרת, המחברים, השנה וכתב העת נכונים, לפי רשומה ב-PubMed או באתר הרשמי של המפרסם.'),
            t('נבדק שהמקור תומך בטענה שבמאמר, ושהניסוח באתר אינו חורג מהממצאים.'),
            t('מקור שלא הצלחנו לאמת אינו משמש לטענה, והטענה הוסרה או נוסחה מחדש.'),
            t('כשלא בוצעה סקירה שיטתית ממצה, אנחנו כותבים "במחקרים שנבדקו לא נמצאו ראיות מספקות", ולא "אין מחקרים".'),
          ]}
        />
        <p>
          {t.rich('ליד כל טענה רפואית מופיע מספר שמפנה לרשימת המקורות בתחתית המאמר. כל המקורות מרוכזים גם ב<0>עמוד המקורות הרפואיים</0>. אימות של מקור אינו אישור רפואי של המאמר שמצטט אותו.', [(c) => <Link href={t.href('/medical-references')} className="font-bold text-deep-red hover:underline">{c}</Link>])}
        </p>
      </InfoSection>

      <InfoSection title={t('ספרות רפואית ונתוני המרפאה')}>
        <p>
          {t('נתונים פנימיים של HANA BI, כמו נתוני המעקב של המרפאה, מוצגים בנפרד מהספרות ומסומנים כנתונים פנימיים. נתון פנימי אינו מוצג כממצא של מחקר, ומחקר של מרפאה אחרת אינו מוצג כהוכחה לתוצאות HANA BI.')}
        </p>
      </InfoSection>

      <InfoSection title={t('ביקורת רפואית')}>
        <p>
          {t('מאמר יסומן "נבדק רפואית", עם שם הרופא ותאריך הבדיקה, רק אחרי שרופא בדק ואישר אותו בפועל. נכון לעכשיו, מאמרי האתר טרם עברו ביקורת רפואית כזו, ולכן אף מאמר אינו מסומן כך.')}
        </p>
      </InfoSection>

      <InfoSection title={t('מצאתם טעות?')}>
        <p>
          {t.rich('אפשר לכתוב לנו ל-<0>info@hanabi.co.il</0>, עם קישור לעמוד ותיאור הטעות.', [(c) => <a href="mailto:info@hanabi.co.il" className="font-bold text-deep-red hover:underline">{c}</a>])}
        </p>
      </InfoSection>

      <InfoSection title={t('מה המידע באתר אינו')}>
        <InfoList items={[t('הוא אינו ייעוץ רפואי אישי.'), t('הוא אינו הבטחה לתוצאה.'), t('הוא אינו תחליף לבדיקה של רופא.')]} />
      </InfoSection>
    </InfoPage>
  )
}
