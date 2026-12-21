'use client'

import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useT } from '@/lib/i18n'

interface ServiceCardProps {
  image: string
  title: string
  description: string
  link: string
  index: number
}

export default function ServiceCard({ image, title, description, link, index }: ServiceCardProps) {
  const t = useT()
  return (
    <Link href={link} className="block">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.6, delay: index * 0.1 }}
        whileHover={{ y: -8 }}
        className="group bg-white rounded-2xl overflow-hidden ring-1 ring-charcoal/10 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.4)] hover:shadow-[0_40px_80px_-40px_rgba(0,0,0,0.5)] transition-shadow duration-500 cursor-pointer h-full"
      >
        {/* Image */}
        <div className="relative w-full aspect-[4/5] overflow-hidden bg-gray-100">
          <Image
            src={image}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          />
        </div>

        {/* Content */}
        <div className="p-6">
          <h3 className="text-2xl font-bold text-charcoal mb-3">{title}</h3>
          <p className="text-charcoal/70 leading-relaxed mb-6 text-lg">
            {description}
          </p>
          <span className="inline-flex items-center gap-2 text-deep-red font-semibold text-sm group-hover:gap-3 transition-all">
            {t('למידע נוסף')}
            <ArrowLeft className="w-4 h-4 ltr:rotate-180" />
          </span>
        </div>
      </motion.div>
    </Link>
  )
}

