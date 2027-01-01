import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { verifySignupOtp } from "@/server/services/otp"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { email?: string; otp?: string }
    if (!body.email || !body.otp) {
      return NextResponse.json({ error: "Email and verification code are required" }, { status: 400 })
    }
    const result = await verifySignupOtp({
      email: body.email,
      otp: body.otp,
      headers: request.headers,
    })
    const payload = NextResponse.json({ ok: true, home: result.home })
    const cookies =
      typeof result.response.headers.getSetCookie === "function"
        ? result.response.headers.getSetCookie()
        : []
    for (const cookie of cookies) {
      payload.headers.append("set-cookie", cookie)
    }
    return payload
  } catch (error) {
    return handleRouteError(error)
  }
}
