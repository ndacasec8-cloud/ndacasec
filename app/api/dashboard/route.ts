import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getAdminDashboard, getRoleDashboard } from "@/server/services/dashboard"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.account.role === "casec_admin") {
      return NextResponse.json(await getAdminDashboard(session.account))
    }
    return NextResponse.json(await getRoleDashboard(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
