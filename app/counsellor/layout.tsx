import type { ReactNode } from "react"
import { requirePageRole } from "@/server/auth/page-guards"

export default async function CounsellorLayout({ children }: { children: ReactNode }) {
  await requirePageRole(["counsellor", "casec_admin", "system_admin"])
  return children
}
