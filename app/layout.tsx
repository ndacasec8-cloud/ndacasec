import type { Metadata, Viewport } from "next"
import { connection } from "next/server"
import { getLiveSchoolConfig, getPublishedDocument, getPublishedVersion } from "@/server/services/overlay"
import { ThemeStyle } from "@/ui/theme-style"
import { ToastProvider } from "@/ui/toast"
import "./globals.css"

export const dynamic = "force-dynamic"

export const generateMetadata = async (): Promise<Metadata> => {
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const version = await getPublishedVersion()
  const bust = `v=${version}`
  return {
    title: `${school.shortName} · ${school.centreName}`,
    description: document.identity.tagline || `${school.centreName}, ${school.schoolName}`,
    manifest: `/manifest.webmanifest?${bust}`,
    icons: {
      icon: [
        { url: `/favicon.ico?${bust}`, sizes: "any" },
        { url: `/icon-192.png?${bust}`, sizes: "192x192", type: "image/png" },
        { url: `/icon-512.png?${bust}`, sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: `/apple-touch-icon.png?${bust}`, sizes: "180x180", type: "image/png" }],
    },
  }
}

export const generateViewport = async (): Promise<Viewport> => {
  const document = await getPublishedDocument()
  return { themeColor: document.theme.headerBackground }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  await connection()
  const document = await getPublishedDocument()
  return (
    <html lang="en" className={document.theme.darkMode ? "dark" : undefined}>
      <body className="antialiased">
        <ThemeStyle />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
