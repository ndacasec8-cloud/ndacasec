import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listAdminEvents, listPublicEvents, saveEvent, setEventStatus } from "@/server/services/content"

export const GET = async (request: Request) => {
  try {
    const url = new URL(request.url)
    if (url.searchParams.get("admin") === "1") {
      const session = await requirePermission("content.manage", request.headers)
      return NextResponse.json({ rows: await listAdminEvents(session.account) })
    }
    return NextResponse.json(await listPublicEvents())
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as Record<string, unknown>
    if (body.action === "status") {
      return NextResponse.json(
        await setEventStatus({
          actor: session.account,
          id: String(body.id ?? ""),
          status: body.status as "draft" | "published" | "cancelled" | "archived",
        }),
      )
    }
    return NextResponse.json(await saveEvent({ ...(body as Parameters<typeof saveEvent>[0]), actor: session.account }), {
      status: 201,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
