// The document (<html>, <body>) is rendered one level down, because its language and direction depend on the address:
// app/(he)/layout.tsx for the Hebrew site and app/[lang]/layout.tsx for the translated ones.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
