import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { cancelConnection, respondToConnection } from "@/server/services/alumni-connect"

export const POST = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as { decision?: "accepted" | "declined" | "blocked" | "cancel" }
    if (body.decision === "cancel") {
      return NextResponse.json(await cancelConnection(session.account, id))
    }
    if (body.decision !== "accepted" && body.decision !== "declined" && body.decision !== "blocked") {
      throw new Error("Connection not found")
    }
    return NextResponse.json(
      await respondToConnection({
        account: session.account,
        connectionId: id,
        decision: body.decision,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
