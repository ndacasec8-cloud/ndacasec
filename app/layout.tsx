import type { Metadata } from "next"
import { connection } from "next/server"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { ThemeStyle } from "@/ui/theme-style"
import "./globals.css"

export const dynamic = "force-dynamic"

export const generateMetadata = async (): Promise<Metadata> => {
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  return {
    title: `${school.shortName} · ${school.centreName}`,
    description: document.identity.tagline || `${school.centreName}, ${school.schoolName}`,
    icons: document.identity.faviconSrc ? { icon: document.identity.faviconSrc } : undefined,
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  await connection()
  return (
    <html lang="en">
      <body className="antialiased">
        <ThemeStyle />
        {children}
      </body>
    </html>
  )
}
