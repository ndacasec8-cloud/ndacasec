import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listClinicQueue, listOwnClinicCases, submitClinicCase } from "@/server/services/clinic"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.permissions.includes("clinic.review")) {
      return NextResponse.json({ rows: await listClinicQueue(session.account) })
    }
    if (session.permissions.includes("clinic.self")) {
      return NextResponse.json({ rows: await listOwnClinicCases(session.account) })
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("clinic.self", request.headers)
    const body = (await request.json()) as {
      cvId?: string
      documentId?: string
      note?: string
    }
    return NextResponse.json(
      await submitClinicCase({
        account: session.account,
        cvId: body.cvId,
        documentId: body.documentId,
        note: body.note,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
