import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { getAllSettings, updateSetting } from "@/server/services/settings"

export const GET = async (request: Request) => {
  try {
    await requirePermission("settings.read", request.headers)
    return NextResponse.json({ settings: await getAllSettings() })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("settings.write", request.headers)
    const body = (await request.json()) as { key?: string; value?: unknown }
    if (!body.key) {
      return NextResponse.json({ error: "Setting key is required" }, { status: 400 })
    }
    const value = await updateSetting({
      key: body.key,
      value: body.value,
      actorAccountId: session.account.id,
      actorUserId: session.userId,
    })
    return NextResponse.json({ key: body.key, value })
  } catch (error) {
    return handleRouteError(error)
  }
}
