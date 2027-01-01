import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export const PageIntro = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <p className="max-w-2xl text-sm text-gray-700">{children}</p>
    {action}
  </div>
)

export const BackLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--color-primary)] hover:underline">
    <ArrowLeft size={18} aria-hidden="true" />
    {children}
  </Link>
)
