export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // The root layout already provides <html> and <body>; nesting them again
  // caused a hydration error that removed the app iframe.
  return <>{children}</>
}
