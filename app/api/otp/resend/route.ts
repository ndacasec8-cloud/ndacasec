import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { resendSignupOtp } from "@/server/services/otp"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { email?: string }
    if (!body.email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }
    await resendSignupOtp(body.email)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
