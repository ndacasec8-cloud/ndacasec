import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  createOpportunity,
  listOwnOpportunities,
  listPublicOpportunities,
  type OpportunityInput,
} from "@/server/services/opportunities"

export const GET = async (request: Request) => {
  try {
    const url = new URL(request.url)
    if (url.searchParams.get("mine") === "1") {
      const session = await requirePermission("opportunity.own", request.headers)
      return NextResponse.json({ rows: await listOwnOpportunities(session.account) })
    }
    return NextResponse.json(
      await listPublicOpportunities({
        query: url.searchParams.get("query") ?? undefined,
        category: url.searchParams.get("category") ?? undefined,
        location: url.searchParams.get("location") ?? undefined,
        sort: url.searchParams.get("sort") === "title" ? "title" : "deadline",
        page: Number(url.searchParams.get("page") ?? "1"),
        pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.own", request.headers)
    const body = (await request.json()) as OpportunityInput
    const created = await createOpportunity(session.account, body)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
