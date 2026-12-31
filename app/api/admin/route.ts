import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"

export const GET = async () => {
  try {
    await requirePermission("admin.access")
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
