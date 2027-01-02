import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { avatarState, removeAvatar, uploadAvatar } from "@/server/services/avatars"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    return NextResponse.json(await avatarState(session.account.id))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const contentType = request.headers.get("content-type") ?? ""
    const bytes = new Uint8Array(await request.arrayBuffer())
    return NextResponse.json(
      await uploadAvatar({
        account: session.account,
        bytes,
        contentType,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}

export const DELETE = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    return NextResponse.json(await removeAvatar({ actor: session.account, accountId: session.account.id }))
  } catch (error) {
    return handleRouteError(error)
  }
}
