import type { ReactNode } from "react"
import { requirePagePermission } from "@/server/auth/page-guards"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requirePagePermission("admin.access")
  return children
}
