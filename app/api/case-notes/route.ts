import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { createCaseNote, listCaseNotes, listCaseSubjects } from "@/server/services/case-notes"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("case_note.write", request.headers)
    const subjectAccountId = new URL(request.url).searchParams.get("subjectAccountId")
    if (!subjectAccountId) {
      return NextResponse.json({ subjects: await listCaseSubjects(session.account) })
    }
    return NextResponse.json({ rows: await listCaseNotes(session.account, subjectAccountId) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("case_note.write", request.headers)
    const body = (await request.json()) as { subjectAccountId?: string; body?: string }
    if (!body.subjectAccountId || !body.body) {
      return NextResponse.json({ error: "Subject and note are required" }, { status: 400 })
    }
    return NextResponse.json(
      await createCaseNote({
        actor: session.account,
        subjectAccountId: body.subjectAccountId,
        body: body.body,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
