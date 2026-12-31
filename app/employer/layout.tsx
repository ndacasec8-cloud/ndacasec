import type { ReactNode } from "react"
import { requirePageRole } from "@/server/auth/page-guards"

export default async function EmployerLayout({ children }: { children: ReactNode }) {
  await requirePageRole(["employer"])
  return children
}
