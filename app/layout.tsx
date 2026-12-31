import type { Metadata } from "next"
import { Source_Sans_3, Source_Serif_4 } from "next/font/google"
import { getSchoolConfig } from "@/server/config/school"
import { ThemeStyle } from "@/ui/theme-style"
import "./globals.css"

const sans = Source_Sans_3({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-loaded",
})

const display = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display-loaded",
})

const school = getSchoolConfig()

export const metadata: Metadata = {
  title: `${school.shortName} · ${school.centreName}`,
  description: `${school.centreName} career portal`,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} antialiased`}>
        <ThemeStyle />
        {children}
      </body>
    </html>
  )
}
