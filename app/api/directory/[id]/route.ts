import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getDirectoryProfile } from "@/server/services/alumni-connect"

export const GET = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    return NextResponse.json(await getDirectoryProfile(session.account, id))
  } catch (error) {
    return handleRouteError(error)
  }
}
