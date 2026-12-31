import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { updateOwnAccount } from "@/server/services/account-admin"

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as {
      fullName?: string
      phone?: string
      preferences?: Record<string, unknown>
      role?: string
      status?: string
    }
    if (body.role || body.status) {
      return NextResponse.json(
        { error: "Role and account status cannot be changed here" },
        { status: 400 },
      )
    }
    await updateOwnAccount({
      account: session.account,
      fullName: body.fullName,
      phone: body.phone,
      preferences: body.preferences,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
