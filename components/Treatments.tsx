'use client'

import { motion } from 'framer-motion'
import ServiceCard from './ServiceCard'
import { useT } from '@/lib/i18n'

const services_HE = [
  
  {
    image: '/assets/gabot.JPG',
    title: 'השתלת גבות',
    description: 'השתלת זקיקים בודדים בעיצוב המותאם למבנה הפנים.',
    link: '/eyebrows',
  },
  {
    image: '/assets/sear.webp',
    title: 'השתלת שיער',
    description: 'צפיפות מקסימלית וקו שיער טבעי בטכנולוגיה קוריאנית מתקדמת.',
    link: '/hair-transplant',
  },
  {
    image: '/assets/risim.webp',
    title: 'השתלת ריסים',
    description: 'מראה עיניים פקוח וריסים מלאים וארוכים ללא צורך בהדבקות.',
    link: '/eyelashes',
  },
  {
    image: '/assets/iprf.webp',
    title: 'טיפול iPRF',
    description: 'התחדשות ביולוגית ושיפור מרקם העור באמצעות משאבים טבעיים בלבד.',
    link: '/iprf',
  },
]

export default function Treatments() {
  const t = useT()
  const services = t.data(services_HE)
  return (
    <section id="treatments" className="py-20 md:py-28 bg-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-4xl md:text-6xl font-extrabold text-charcoal mb-6 leading-tight">
            {t('הטיפולים שלנו שמחזירים את המראה הטבעי')}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, index) => (
            <ServiceCard
              key={index}
              image={service.image}
              title={service.title}
              description={service.description}
              link={service.link}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

