import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import {
  exportOpportunityApplicationsCsv,
  listOpportunityApplications,
} from "@/server/services/recruitment"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("application.own_opportunity", request.headers)
    const { id } = await context.params
    const url = new URL(request.url)
    if (url.searchParams.get("export") === "csv") {
      const csv = await exportOpportunityApplicationsCsv(session.account, id)
      return new NextResponse(csv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="applications-${id}.csv"`,
        },
      })
    }
    return NextResponse.json(
      await listOpportunityApplications({
        actor: session.account,
        opportunityId: id,
        status: url.searchParams.get("status") ?? undefined,
        faculty: url.searchParams.get("faculty") ?? undefined,
        department: url.searchParams.get("department") ?? undefined,
        level: url.searchParams.get("level") ?? undefined,
        graduationYear: url.searchParams.get("graduationYear")
          ? Number(url.searchParams.get("graduationYear"))
          : undefined,
        query: url.searchParams.get("query") ?? undefined,
        sort:
          url.searchParams.get("sort") === "status" || url.searchParams.get("sort") === "department"
            ? (url.searchParams.get("sort") as "status" | "department")
            : "date",
        page: Number(url.searchParams.get("page") ?? "1"),
        pageSize: Number(url.searchParams.get("pageSize") ?? "20"),
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
