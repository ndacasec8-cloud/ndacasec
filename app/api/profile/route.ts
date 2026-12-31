import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { getOwnProfile, updateProfile, type ProfileInput } from "@/server/services/profiles"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("profile.self", request.headers)
    return NextResponse.json(await getOwnProfile(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("profile.self", request.headers)
    const body = (await request.json()) as ProfileInput
    return NextResponse.json(await updateProfile(session.account, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
