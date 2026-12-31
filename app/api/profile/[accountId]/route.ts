import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getAccountById } from "@/server/services/accounts"
import { getProfileForAccount, updateProfile, type ProfileInput } from "@/server/services/profiles"
import { assertSameOrigin } from "@/server/http"

export const GET = async (
  request: Request,
  context: { params: Promise<{ accountId: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
    const { accountId } = await context.params
    return NextResponse.json(await getProfileForAccount(accountId, session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ accountId: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { accountId } = await context.params
    const subject = await getAccountById(accountId)
    if (!subject) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }
    const body = (await request.json()) as ProfileInput
    return NextResponse.json(await updateProfile(subject, body, session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
