import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listOwnOutcomeSurveys, outcomeSummary, submitOutcome } from "@/server/services/alumni-campus"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.account.role === "alumni") {
      return NextResponse.json({ rows: await listOwnOutcomeSurveys(session.account) })
    }
    return NextResponse.json(await outcomeSummary(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("outcome.self", request.headers)
    const body = (await request.json()) as {
      wave?: "6m" | "12m"
      destination?: "employed" | "nysc" | "further_study" | "unemployed" | "other"
      organisationName?: string
    }
    if (!body.wave || !body.destination) {
      return NextResponse.json({ error: "Outcome details are required" }, { status: 400 })
    }
    return NextResponse.json(
      await submitOutcome({
        account: session.account,
        wave: body.wave,
        destination: body.destination,
        organisationName: body.organisationName,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
