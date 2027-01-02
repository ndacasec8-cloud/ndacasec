import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listAdminApplications } from "@/server/services/recruitment"

export const GET = async (request: Request) => {
  try {
    await requirePermission("applications.oversee", request.headers)
    const url = new URL(request.url)
    return NextResponse.json(
      await listAdminApplications({
        query: url.searchParams.get("query") ?? undefined,
        status: url.searchParams.get("status") ?? undefined,
        organisationId: url.searchParams.get("organisationId") ?? undefined,
        opportunityId: url.searchParams.get("opportunityId") ?? undefined,
        page: Number(url.searchParams.get("page") ?? "1"),
        pageSize: Number(url.searchParams.get("pageSize") ?? "20"),
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
