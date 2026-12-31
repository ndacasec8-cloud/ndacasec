import type { ReactNode } from "react"
import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { LogoutButton } from "@/ui/logout-button"

export const RoleShell = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => {
  const school = getSchoolConfig()
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--color-card)] focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-[var(--color-border)] bg-[var(--color-card)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-[family-name:var(--font-display)] text-lg font-semibold">
            {school.shortName}
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/account" className="inline-flex min-h-11 items-center underline">
              Account
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
