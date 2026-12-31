import { NextResponse } from "next/server"
import { requireGatedAccess, requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listOwnApplications,
  previewApplication,
  submitApplication,
  type ApplicationAnswerInput,
} from "@/server/services/applications"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("application.self", request.headers)
    const url = new URL(request.url)
    const previewId = url.searchParams.get("preview")
    if (previewId) {
      await requireGatedAccess(request.headers)
      return NextResponse.json(await previewApplication(session.account, previewId))
    }
    return NextResponse.json({ rows: await listOwnApplications(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("application.self", request.headers)
    await requireGatedAccess(request.headers)
    const body = (await request.json()) as {
      opportunityId?: string
      answers?: ApplicationAnswerInput[]
    }
    if (!body.opportunityId) {
      return NextResponse.json({ error: "Opportunity is required" }, { status: 400 })
    }
    const created = await submitApplication({
      account: session.account,
      opportunityId: body.opportunityId,
      answers: body.answers ?? [],
    })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
