'use client'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { useT } from '@/lib/i18n'

export default function Privacy() {
  const t = useT()
  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="pt-32 pb-20 bg-medical-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold text-charcoal mb-12 text-center">{t('מדיניות פרטיות')}</h1>

          <div className="prose prose-lg max-w-none text-charcoal/80 space-y-8" dir="rtl">
            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('1. כללי')}</h2>
              <p>{t('קליניקה HANA BI (להלן: "הקליניקה") מכבדת את פרטיות המשתמשים באתר. מדיניות זו מסבירה כיצד אנו אוספים, משתמשים ושומרים על המידע המתקבל דרך האתר.')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('2. איסוף המידע')}</h2>
              <p>{t('המידע הנאסף באתר מתחלק לשני סוגים:')}</p>
              <p>{t.rich('<0>2.1. מידע שנמסר מרצון:</0> בעת השארת פרטים בטפסי יצירת קשר, אנו אוספים פרטים כגון שם מלא, מספר טלפון וכתובת דוא"ל. במידה ותבחר להעלות תמונות או מידע רפואי ראשוני לצורך ייעוץ (כגון מצב השיער או העור), מידע זה ייחשב כמידע אישי רגיש ויזכה להגנה מחמירה.', [(c) => <strong>{c}</strong>])}</p>
              <p>{t.rich('<0>2.2. מידע טכני:</0> מידע שנאסף אוטומטית כגון כתובת IP, סוג דפדפן, זמן שהייה באתר ודפים שנצפו.', [(c) => <strong>{c}</strong>])}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('3. השימוש במידע')}</h2>
              <p>{t('המידע משמש למטרות הבאות:')}</p>
              <ul className="list-disc list-inside space-y-2 mt-2">
                <li>{t('יצירת קשר ותיאום תורים לייעוץ או טיפול (השתלות שיער, גבות, הצערת עור וכו\').')}</li>
                <li>{t('התאמת הטיפול לצרכי המטופל בהתבסס על נתונים אישיים.')}</li>
                <li>{t('שליחת עדכונים, ניוזלטרים ותכנים שיווקיים (בכפוף להסכמתך, אותה ניתן לבטל בכל עת).')}</li>
                <li>{t('שיפור חוויית המשתמש וניתוח סטטיסטי של פעילות האתר.')}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('4. העברת מידע לצד שלישי')}</h2>
              <p>{t('הקליניקה לא תעביר את פרטיך לצדדים שלישיים, למעט במקרים הבאים:')}</p>
              <ul className="list-disc list-inside space-y-2 mt-2">
                <li>{t('לספקים המעניקים שירותי מחשוב, אחסון או מערכות דיוור הפועלים מטעם הקליניקה.')}</li>
                <li>{t('במקרה של חובה חוקית או צו שיפוטי.')}</li>
                <li>{t('לצורך הגנה על זכויותיה המשפטיות של הקליניקה במקרה של הליך משפטי.')}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('5. עוגיות (Cookies)')}</h2>
              <p>{t('האתר משתמש ב-Cookies ובטכנולוגיות ניטור דומות כדי להתאים את הגלישה להעדפותיך האישיות ולצרכי אבטחה. ניתן לנטרל את השימוש בעוגיות דרך הגדרות הדפדפן, אולם הדבר עלול לפגוע בתפקוד חלק מחלקי האתר.')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('6. אבטחת מידע')}</h2>
              <p>{t('הקליניקה נוקטת באמצעי זהירות טכנולוגיים וארגוניים מקובלים כדי להגן על המידע מפני גישה בלתי מורשית. עם זאת, אין אבטחה מוחלטת ברשת האינטרנט והמשתמש מצהיר כי הוא מודע לכך.')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('7. זכות לעיין ולמחוק מידע')}</h2>
              <p>{t('בהתאם לחוק הגנת הפרטיות, התשמ"א-1981, כל אדם זכאי לעיין במידע עליו המוחזק במאגר מידע. במידה והמידע אינו מדויק או שברצונך למחוק אותו, ניתן לפנות אלינו בפרטי הקשר המופיעים מטה.')}</p>
            </section>

            <section className="bg-soft-beige/30 rounded-2xl p-6">
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('יצירת קשר')}</h2>
              <p>{t('בכל שאלה בנוגע למדיניות הפרטיות, ניתן לפנות אלינו:')}</p>
              <ul className="list-disc list-inside space-y-2 mt-2">
                <li>{t('טלפון:')} <a href="tel:+972585065359" className="text-deep-red hover:underline" dir="ltr">058-506-5359</a></li>
                <li>{t('דוא"ל:')} <a href="mailto:hanabi@gmail.com" className="text-deep-red hover:underline">hanabi@gmail.com</a></li>
              </ul>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  )
}
