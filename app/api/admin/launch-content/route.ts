import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { seedLaunchContent } from "@/server/services/launch-content"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    return NextResponse.json(await seedLaunchContent(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
