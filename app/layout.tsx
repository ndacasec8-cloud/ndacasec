import type { Metadata } from "next"
import { getSchoolConfig } from "@/server/config/school"
import { ThemeStyle } from "@/ui/theme-style"
import "./globals.css"

const school = getSchoolConfig()

export const metadata: Metadata = {
  title: `${school.shortName} · ${school.centreName}`,
  description: `${school.centreName}, ${school.schoolName}`,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ThemeStyle />
        {children}
      </body>
    </html>
  )
}
