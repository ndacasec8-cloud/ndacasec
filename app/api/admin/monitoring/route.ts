import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { getMonitoringSnapshot } from "@/server/services/monitoring"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("reports.read", request.headers)
    return NextResponse.json(await getMonitoringSnapshot(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}
