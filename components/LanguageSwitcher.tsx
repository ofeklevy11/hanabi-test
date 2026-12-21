'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { LOCALES, LOCALE_INFO, localizeHref, splitLocale } from '@/lib/i18n/config'

// Language menu. Hebrew is the main site; each option opens the same page in that language.
// `onDark` is for the white-on-photo state (a transparent navbar or a landing page hero).
export default function LanguageSwitcher({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const t = useT()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { path } = splitLocale(pathname)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={className}>
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${t('בחירת שפה')}: ${LOCALE_INFO[t.locale].name}`}
        className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-deep-red/40 ${
          onDark
            ? 'border-white/40 text-white hover:bg-white/15'
            : 'border-charcoal/15 text-charcoal hover:border-deep-red/50 hover:text-deep-red'
        }`}
      >
        <Globe className="h-4 w-4" aria-hidden />
        <span>{LOCALE_INFO[t.locale].short}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <ul className="absolute top-full end-0 z-[60] mt-2 w-44 overflow-hidden rounded-2xl border border-gray-100 bg-white py-2 shadow-modern-lg">
          {LOCALES.map((l) => {
            const current = l === t.locale
            return (
              <li key={l}>
                <a
                  href={localizeHref(path, l)}
                  hrefLang={LOCALE_INFO[l].htmlLang}
                  lang={LOCALE_INFO[l].htmlLang}
                  dir={LOCALE_INFO[l].dir}
                  aria-current={current ? 'true' : undefined}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition-colors ${
                    current ? 'font-bold text-deep-red' : 'font-medium text-charcoal/80 hover:bg-deep-red/5 hover:text-deep-red'
                  }`}
                >
                  {LOCALE_INFO[l].name}
                  {current && <Check className="h-4 w-4" aria-hidden />}
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
    </div>
  )
}
