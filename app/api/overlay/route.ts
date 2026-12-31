import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { getOverlayPayload, updateOverlay, type OverlayPayload } from "@/server/services/overlay"

export const GET = async (request: Request) => {
  try {
    await requireSession(request.headers)
    return NextResponse.json(await getOverlayPayload())
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as OverlayPayload
    return NextResponse.json(await updateOverlay(session.account, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
