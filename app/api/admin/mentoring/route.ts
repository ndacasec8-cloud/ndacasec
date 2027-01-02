import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { closeMentoringReport, listMentoringReports } from "@/server/services/alumni-campus"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("users.manage", request.headers)
    return NextResponse.json({ rows: await listMentoringReports(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const body = (await request.json()) as { reportId?: string; outcome?: string }
    if (!body.reportId) {
      return NextResponse.json({ error: "Report is required" }, { status: 400 })
    }
    return NextResponse.json(
      await closeMentoringReport({
        actor: session.account,
        reportId: body.reportId,
        outcome: body.outcome ?? "",
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
