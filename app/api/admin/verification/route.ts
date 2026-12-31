import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listImportHistory, listPendingCases } from "@/server/services/verification"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    return NextResponse.json({
      cases: await listPendingCases(),
      imports: await listImportHistory(),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
