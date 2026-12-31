import { NextResponse } from "next/server"
import { requireGatedAccess } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"

export const GET = async (request: Request) => {
  try {
    const session = await requireGatedAccess(request.headers)
    return NextResponse.json({ ok: true, status: session.account.status })
  } catch (error) {
    return handleRouteError(error)
  }
}
