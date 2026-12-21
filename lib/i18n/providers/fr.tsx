'use client'

import I18nProvider from '../provider'
import dict from '../dict/fr.client.json'

export default function Provider({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="fr" dict={dict}>{children}</I18nProvider>
}
