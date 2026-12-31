import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  createOpportunity,
  listAdminOpportunities,
  submitOpportunity,
  type OpportunityInput,
} from "@/server/services/opportunities"

export const GET = async (request: Request) => {
  try {
    await requirePermission("opportunities.manage", request.headers)
    const status = new URL(request.url).searchParams.get("status") ?? undefined
    return NextResponse.json({ rows: await listAdminOpportunities(status) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunities.manage", request.headers)
    const body = (await request.json()) as OpportunityInput
    const created = await createOpportunity(session.account, body, true)
    const submitted = await submitOpportunity(session.account, created.id)
    return NextResponse.json(submitted, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
