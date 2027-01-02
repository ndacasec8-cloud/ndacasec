import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/ui/button"

export const PageIntro = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <p className="type-help max-w-2xl">{children}</p>
    {action}
  </div>
)

export const BackLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Button href={href} variant="secondary" className="mb-3 gap-2">
    <ArrowLeft size={16} aria-hidden="true" />
    {children}
  </Button>
)
