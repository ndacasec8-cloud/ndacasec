import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  attachOrganisationDocument,
  getEmployerOnboarding,
  submitOrganisationForReview,
  updateOrganisationProfile,
} from "@/server/services/employers"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("organisation.self", request.headers)
    return NextResponse.json(await getEmployerOnboarding(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("organisation.self", request.headers)
    const body = (await request.json()) as Record<string, string>
    await updateOrganisationProfile(session.account, body)
    return NextResponse.json(await getEmployerOnboarding(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("organisation.self", request.headers)
    const body = (await request.json()) as {
      documentId?: string
      kind?: "cac_certificate" | "company_profile" | "contact_identification"
    }
    if (!body.documentId || !body.kind) {
      return NextResponse.json({ error: "Document and kind are required" }, { status: 400 })
    }
    await attachOrganisationDocument(session.account, body.documentId, body.kind)
    return NextResponse.json(await getEmployerOnboarding(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PUT = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("organisation.self", request.headers)
    return NextResponse.json(await submitOrganisationForReview(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
