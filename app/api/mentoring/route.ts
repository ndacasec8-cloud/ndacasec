import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listMentoringRequests,
  reportMentoringAbuse,
  requestMentoring,
  respondToMentoring,
} from "@/server/services/alumni-campus"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("mentoring.self", request.headers)
    return NextResponse.json({ rows: await listMentoringRequests(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("mentoring.self", request.headers)
    const body = (await request.json()) as {
      mentorAccountId?: string
      message?: string
      requestId?: string
      decision?: "accepted" | "declined"
      scheduledAt?: string
      reportReason?: string
      directoryAccountId?: string
      mentoringRequestId?: string
    }
    if (body.reportReason) {
      return NextResponse.json(
        await reportMentoringAbuse({
          actor: session.account,
          reason: body.reportReason,
          directoryAccountId: body.directoryAccountId,
          mentoringRequestId: body.mentoringRequestId,
        }),
        { status: 201 },
      )
    }
    if (body.requestId && body.decision) {
      return NextResponse.json(
        await respondToMentoring({
          account: session.account,
          requestId: body.requestId,
          decision: body.decision,
          scheduledAt: body.scheduledAt,
        }),
      )
    }
    if (!body.mentorAccountId || !body.message) {
      return NextResponse.json({ error: "Mentoring details are required" }, { status: 400 })
    }
    return NextResponse.json(
      await requestMentoring({
        account: session.account,
        mentorAccountId: body.mentorAccountId,
        message: body.message,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
