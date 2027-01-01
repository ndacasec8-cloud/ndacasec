import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  getDraftDocument,
  getOverlayPayload,
  getPublishedDocument,
  listOverlayVersions,
  publishOverlay,
  resetOverlay,
  revertOverlay,
  saveOverlayDraft,
  updateOverlay,
  type OverlayPayload,
} from "@/server/services/overlay"
import { contrastWarnings } from "@/server/customiser/validate"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    const url = new URL(request.url)
    if (url.searchParams.get("editor") === "1") {
      await requirePermission("settings.write", request.headers)
      const draft = await getDraftDocument()
      return NextResponse.json({
        draft,
        published: await getPublishedDocument(),
        versions: await listOverlayVersions(),
        warnings: contrastWarnings(draft),
      })
    }
    void session
    return NextResponse.json(await getOverlayPayload())
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("settings.write", request.headers)
    const body = (await request.json()) as OverlayPayload & { action?: string; document?: unknown }
    if (body.action === "draft") {
      return NextResponse.json(await saveOverlayDraft(session.account, body))
    }
    if (body.action === "publish") {
      return NextResponse.json(await publishOverlay(session.account, body.document ?? body))
    }
    if (body.action === "revert") {
      return NextResponse.json(await revertOverlay(session.account))
    }
    if (body.action === "reset") {
      return NextResponse.json(await resetOverlay(session.account))
    }
    return NextResponse.json(await updateOverlay(session.account, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
