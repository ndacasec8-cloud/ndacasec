import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { followUpEnquiry } from "@/server/services/enquiries"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as { message?: string }
    return NextResponse.json(
      await followUpEnquiry({
        account: session.account,
        id,
        body: body.message ?? "",
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
