import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listAuditLogs } from "@/server/services/audit"

export const GET = async (request: Request) => {
  try {
    await requirePermission("audit.read", request.headers)
    const url = new URL(request.url)
    const limit = Math.min(100, Number(url.searchParams.get("limit") ?? "50"))
    const offset = Math.max(0, Number(url.searchParams.get("offset") ?? "0"))
    const query = url.searchParams.get("query") ?? undefined
    const action = url.searchParams.get("action") ?? undefined
    const rows = await listAuditLogs(limit, offset, query, action)
    return NextResponse.json({ rows })
  } catch (error) {
    return handleRouteError(error)
  }
}
