import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { acceptInvitation } from "@/server/services/invitations"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as {
      token?: string
      fullName?: string
      password?: string
      privacyAccepted?: boolean
    }
    if (!body.token || !body.fullName || !body.password) {
      return NextResponse.json({ error: "Invitation details are incomplete" }, { status: 400 })
    }
    const result = await acceptInvitation({
      token: body.token,
      fullName: body.fullName,
      password: body.password,
      privacyAccepted: Boolean(body.privacyAccepted),
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
