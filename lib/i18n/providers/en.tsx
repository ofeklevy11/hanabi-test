'use client'

import I18nProvider from '../provider'
import dict from '../dict/en.client.json'

export default function Provider({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="en" dict={dict}>{children}</I18nProvider>
}
