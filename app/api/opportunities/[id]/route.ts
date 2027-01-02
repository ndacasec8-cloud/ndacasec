import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  checkEligibility,
  getPublicOpportunity,
  submitOpportunity,
  updateOpportunity,
  withdrawOpportunity,
  type OpportunityInput,
} from "@/server/services/opportunities"
import { getPortalSession } from "@/server/auth/session"
import { getOwnProfile } from "@/server/services/profiles"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { id } = await context.params
    const detail = await getPublicOpportunity(id)
    const session = await getPortalSession(request.headers)
    let eligibility = null
    if (session && (session.account.role === "student" || session.account.role === "alumni")) {
      const profile = await getOwnProfile(session.account)
      eligibility = checkEligibility(detail.listing.eligibility as Record<string, unknown>, profile)
    }
    return NextResponse.json({ ...detail, eligibility })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.own", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as { action?: "submit" | "withdraw" }
    if (body.action === "withdraw") {
      await withdrawOpportunity(session.account, id)
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json(await submitOpportunity(session.account, id))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.own", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as OpportunityInput & { action?: "update" }
    if (body.action && body.action !== "update") {
      return NextResponse.json({ error: "Action is not allowed" }, { status: 400 })
    }
    return NextResponse.json(await updateOpportunity(session.account, id, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
