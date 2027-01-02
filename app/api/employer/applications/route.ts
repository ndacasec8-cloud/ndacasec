import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listEmployerApplications } from "@/server/services/recruitment"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("application.own_opportunity", request.headers)
    const url = new URL(request.url)
    const result = await listEmployerApplications({
      actor: session.account,
      opportunityId: url.searchParams.get("listing") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    })
    if (url.searchParams.get("format") === "csv") {
      const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)
      const csv = [
        "Applicant,Email,Listing,Status,Submitted",
        ...result.rows.map((row) =>
          [row.fullName, row.email, row.title, row.status, row.submittedAt.toISOString()].map(cell).join(","),
        ),
      ].join("\n")
      return new NextResponse(csv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=applicants.csv",
        },
      })
    }
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
