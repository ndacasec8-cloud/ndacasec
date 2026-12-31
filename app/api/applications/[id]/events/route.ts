import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getApplicationForViewer } from "@/server/services/applications"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const detail = await getApplicationForViewer(id, session.account)
    return NextResponse.json({ rows: detail.events })
  } catch (error) {
    return handleRouteError(error)
  }
}
