import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { attachOpportunityImage } from "@/server/services/media-images"

export const POST = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const bytes = new Uint8Array(await request.arrayBuffer())
    return NextResponse.json(await attachOpportunityImage({ actor: session.account, opportunityId: id, bytes }))
  } catch (error) {
    return handleRouteError(error)
  }
}
