import { NextResponse } from "next/server"
import { isCentreAdmin } from "@/server/auth/roles"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  createSiwesRequest,
  listAssignedEvaluations,
  listOwnSiwes,
  searchSiwes,
} from "@/server/services/siwes"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    const url = new URL(request.url)
    if (isCentreAdmin(session.account.role)) {
      return NextResponse.json({
        rows: await searchSiwes({
          actor: session.account,
          faculty: url.searchParams.get("faculty") ?? undefined,
          department: url.searchParams.get("department") ?? undefined,
          level: url.searchParams.get("level") ?? undefined,
          graduationYear: url.searchParams.get("graduationYear")
            ? Number(url.searchParams.get("graduationYear"))
            : undefined,
          status: url.searchParams.get("status") ?? undefined,
          session: url.searchParams.get("session") ?? undefined,
        }),
      })
    }
    if (session.permissions.includes("siwes.evaluate_assigned")) {
      return NextResponse.json({ rows: await listAssignedEvaluations(session.account) })
    }
    if (session.permissions.includes("siwes.self")) {
      return NextResponse.json({ rows: await listOwnSiwes(session.account) })
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("siwes.self", request.headers)
    const body = (await request.json()) as {
      organisationName?: string
      startsOn?: string
      endsOn?: string
      sessionLabel?: string
      requestDocumentId?: string
    }
    if (!body.organisationName) {
      return NextResponse.json({ error: "Organisation name is required" }, { status: 400 })
    }
    return NextResponse.json(
      await createSiwesRequest({
        account: session.account,
        organisationName: body.organisationName,
        startsOn: body.startsOn,
        endsOn: body.endsOn,
        sessionLabel: body.sessionLabel,
        requestDocumentId: body.requestDocumentId,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
