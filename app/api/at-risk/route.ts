import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listAtRisk, raiseAutomaticAtRisk, setAtRiskFlag } from "@/server/services/case-notes"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("at_risk.manage", request.headers)
    return NextResponse.json({ rows: await listAtRisk(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("at_risk.manage", request.headers)
    const body = (await request.json()) as {
      action?: "flag" | "clear" | "scan"
      subjectAccountId?: string
      reasonCategory?: "empty_profile" | "no_applications" | "missed_appointments" | "staff_judgement"
      note?: string
    }
    if (body.action === "scan") {
      return NextResponse.json({ raised: await raiseAutomaticAtRisk() })
    }
    if (!body.subjectAccountId || !body.reasonCategory) {
      return NextResponse.json({ error: "Flag details are required" }, { status: 400 })
    }
    return NextResponse.json(
      await setAtRiskFlag({
        actor: session.account,
        subjectAccountId: body.subjectAccountId,
        reasonCategory: body.reasonCategory,
        note: body.note,
        active: body.action !== "clear",
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
