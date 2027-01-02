import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listPublicResources, openResource, saveResource, setResourceStatus } from "@/server/services/content"

export const GET = async (request: Request) => {
  try {
    const id = new URL(request.url).searchParams.get("id")
    if (id) return NextResponse.json(await openResource(id))
    return NextResponse.json({ rows: await listPublicResources() })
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
        await setResourceStatus({
          actor: session.account,
          id: String(body.id ?? ""),
          status: body.status as "draft" | "published" | "archived",
        }),
      )
    }
    return NextResponse.json(
      await saveResource({ ...(body as Parameters<typeof saveResource>[0]), actor: session.account }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
