import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listNotificationHistory,
  listPreferences,
  markNotificationRead,
  updatePreference,
} from "@/server/services/notifications"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("notification.self", request.headers)
    const url = new URL(request.url)
    if (url.searchParams.get("preferences") === "1") {
      return NextResponse.json({ rows: await listPreferences(session.account.id) })
    }
    if (url.searchParams.get("bell") === "1") {
      const history = await listNotificationHistory(session.account.id, 1, 5)
      const { unreadNotificationCount } = await import("@/server/services/notifications")
      return NextResponse.json({
        rows: history.rows,
        unread: await unreadNotificationCount(session.account.id),
      })
    }
    const page = Number(url.searchParams.get("page") ?? "1")
    return NextResponse.json(await listNotificationHistory(session.account.id, Number.isInteger(page) ? page : 1, 20))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("notification.self", request.headers)
    const body = (await request.json()) as {
      notificationId?: string
      markAll?: boolean
      eventCategory?: string
      emailEnabled?: boolean
      inAppEnabled?: boolean
    }
    if (body.markAll) {
      const { markAllNotificationsRead } = await import("@/server/services/notifications")
      await markAllNotificationsRead(session.account.id)
      return NextResponse.json({ ok: true })
    }
    if (body.notificationId) {
      await markNotificationRead(session.account.id, body.notificationId)
      return NextResponse.json({ ok: true })
    }
    if (body.eventCategory != null && body.emailEnabled != null && body.inAppEnabled != null) {
      return NextResponse.json({
        rows: await updatePreference({
          accountId: session.account.id,
          eventCategory: body.eventCategory,
          emailEnabled: body.emailEnabled,
          inAppEnabled: body.inAppEnabled,
        }),
      })
    }
    return NextResponse.json({ error: "Notification update is incomplete" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
