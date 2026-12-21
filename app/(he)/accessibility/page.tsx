'use client'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { useT } from '@/lib/i18n'

export default function Accessibility() {
  const t = useT()
  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="pt-32 pb-20 bg-medical-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold text-charcoal mb-12 text-center">{t('הצהרת נגישות')}</h1>

          <div className="prose prose-lg max-w-none text-charcoal/80 space-y-8" dir="rtl">
            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('1. מחויבות הארגון')}</h2>
              <p>{t('קליניקה HANA BI מייחסת חשיבות עליונה למתן שירות שוויוני ומכבד לכלל הלקוחות, לרבות אנשים עם מוגבלות. אנו פועלים להנגשת האתר באופן שיאפשר גלישה נוחה ועצמאית לכל אדם.')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('2. התאמות הנגישות באתר')}</h2>
              <p>{t('האתר נבנה והותאם בהתאם להמלצות התקן הישראלי (ת"י 5568) לנגישות תכנים באינטרנט ברמת AA ובהתאם למסמך WCAG2.0 הבינלאומי.')}</p>
              <ul className="list-disc list-inside space-y-3 mt-4">
                <li>{t.rich('<0>ניווט מקלדת:</0> ניתן לגלוש באתר באמצעות המקלדת בלבד (Tab, Arrows, Enter).', [(c) => <strong>{c}</strong>])}</li>
                <li>{t.rich('<0>תאימות לקוראי מסך:</0> האתר מותאם לעבודה עם תוכנות קוראות מסך עבור עיוורים וכבדי ראייה.', [(c) => <strong>{c}</strong>])}</li>
                <li>{t.rich('<0>חזותיות:</0> קיימת הקפדה על ניגודיות צבעים, הגדלת גופנים ואפשרות לעצירת אלמנטים נעים.', [(c) => <strong>{c}</strong>])}</li>
                <li>{t.rich('<0>טפסים:</0> הנגשת טפסים ליצירת קשר כך שיהיו קריאים ומובנים.', [(c) => <strong>{c}</strong>])}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('3. הנגשת המקום (הקליניקה)')}</h2>
              <p>{t('הקליניקה מונגשת לאנשים עם מוגבלות בהתאם לתקנות הנגישות הנדרשות.')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('4. החרגות נגישות')}</h2>
              <p>{t('למרות מאמצינו, ייתכן שחלקים מסוימים באתר (כגון סרטונים ישנים או תמונות חיצוניות) טרם הונגשו במלואם. אנו ממשיכים לפעול לשיפור הנגישות בכל עת.')}</p>
            </section>

            <section className="bg-soft-beige/30 rounded-2xl p-6">
              <h2 className="text-2xl font-bold text-charcoal mb-4">{t('5. יצירת קשר בנושא נגישות')}</h2>
              <p>{t('אם נתקלתם בקושי בגלישה או שיש לכם הצעה לשיפור, נשמח לעמוד לשירותכם:')}</p>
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
