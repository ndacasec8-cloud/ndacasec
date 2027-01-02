import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import {
  buildReport,
  exportReportCsv,
  exportReportPdf,
  REPORT_TITLES,
  type ReportKey,
} from "@/server/services/reports"

const isReportKey = (value: string): value is ReportKey => value in REPORT_TITLES

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("reports.read", request.headers)
    const url = new URL(request.url)
    const key = url.searchParams.get("key") ?? "users"
    if (!isReportKey(key)) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 })
    }
    const filters = {
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      faculty: url.searchParams.get("faculty") ?? undefined,
      department: url.searchParams.get("department") ?? undefined,
      level: url.searchParams.get("level") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      year: url.searchParams.get("year") ?? undefined,
    }
    const format = url.searchParams.get("format")
    if (format === "csv") {
      const csv = await exportReportCsv(session.account, key, filters)
      return new NextResponse(csv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="${key}-report.csv"`,
        },
      })
    }
    if (format === "pdf") {
      const pdf = await exportReportPdf(session.account, key, filters)
      return new NextResponse(Buffer.from(pdf), {
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename="${key}-report.pdf"`,
        },
      })
    }
    return NextResponse.json(await buildReport(session.account, key, filters))
  } catch (error) {
    return handleRouteError(error)
  }
}
