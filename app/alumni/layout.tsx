import type { ReactNode } from "react"
import { requirePageRole } from "@/server/auth/page-guards"

export default async function AlumniLayout({ children }: { children: ReactNode }) {
  await requirePageRole(["alumni"])
  return children
}
