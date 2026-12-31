import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getOwnReadiness, readinessRollup } from "@/server/services/alumni-campus"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.account.role === "employer") {
      return NextResponse.json({ error: "Readiness score not found" }, { status: 404 })
    }
    if (session.account.role === "casec_admin") {
      return NextResponse.json(await readinessRollup(session.account))
    }
    return NextResponse.json(await getOwnReadiness(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
