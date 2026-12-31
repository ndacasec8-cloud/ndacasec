import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listNotifications } from "@/server/services/notifications"

export const GET = async () => {
  try {
    const session = await requirePermission("notification.self")
    return NextResponse.json({ rows: await listNotifications(session.account.id) })
  } catch (error) {
    return handleRouteError(error)
  }
}
