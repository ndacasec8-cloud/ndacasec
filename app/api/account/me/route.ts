import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { homeForAccount } from "@/server/services/onboarding"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    return NextResponse.json({
      id: session.account.id,
      role: session.account.role,
      status: session.account.status,
      fullName: session.account.fullName,
      email: session.account.email,
      home: await homeForAccount(session.account),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
