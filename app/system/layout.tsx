import type { ReactNode } from "react"
import { requirePagePermission } from "@/server/auth/page-guards"

export default async function SystemLayout({ children }: { children: ReactNode }) {
  await requirePagePermission("system.access")
  return children
}
