import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { completeFollowUp, createFollowUp, listFollowUps } from "@/server/services/case-notes"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("case_note.write", request.headers)
    const subjectAccountId = new URL(request.url).searchParams.get("subjectAccountId") ?? undefined
    return NextResponse.json({ rows: await listFollowUps(session.account, subjectAccountId) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("case_note.write", request.headers)
    const body = (await request.json()) as {
      subjectAccountId?: string
      title?: string
      dueAt?: string
      taskId?: string
      action?: "complete"
    }
    if (body.action === "complete" && body.taskId) {
      return NextResponse.json(await completeFollowUp(session.account, body.taskId))
    }
    if (!body.subjectAccountId || !body.title || !body.dueAt) {
      return NextResponse.json({ error: "Follow-up details are required" }, { status: 400 })
    }
    return NextResponse.json(
      await createFollowUp({
        actor: session.account,
        subjectAccountId: body.subjectAccountId,
        title: body.title,
        dueAt: body.dueAt,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
