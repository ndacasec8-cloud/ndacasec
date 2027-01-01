import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  assertPublicRole,
  registerEmployer,
  registerStudent,
} from "@/server/services/registration"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as Record<string, unknown>
    const role = assertPublicRole(String(body.role ?? ""))
    if (role === "student") {
      const result = await registerStudent({
        fullName: String(body.fullName ?? ""),
        email: String(body.email ?? ""),
        password: String(body.password ?? ""),
        privacyAccepted: Boolean(body.privacyAccepted),
      })
      return NextResponse.json(result, { status: 201 })
    }
    const result = await registerEmployer({
      organisationName: String(body.organisationName ?? ""),
      email: String(body.email ?? ""),
      phone: String(body.phone ?? ""),
      password: String(body.password ?? ""),
      privacyAccepted: Boolean(body.privacyAccepted),
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
