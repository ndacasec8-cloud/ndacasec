import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listImportHistory, listPendingCases, searchVerificationCases } from "@/server/services/verification"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    const url = new URL(request.url)
    if (url.searchParams.get("format") === "csv") {
      const result = await searchVerificationCases({
        query: url.searchParams.get("query") ?? undefined,
        status: url.searchParams.get("status") ?? undefined,
        kind: url.searchParams.get("kind") ?? undefined,
        page: 1,
        pageSize: 2000,
      })
      const cell = (value: string | null) => {
        const text = value ?? ""
        return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
      }
      const lines = result.rows.map((row) =>
        [row.fullName, row.matricNumber, row.faculty, row.department, row.programme, row.level, row.graduationYear, row.academicStatus, row.kind, row.status, row.createdAt.toISOString()]
          .map((value) => cell(value == null ? null : String(value)))
          .join(","),
      )
      return new NextResponse(["Name,Matric number,Faculty,Department,Programme,Level,Graduation year,Academic status,Kind,Status,Opened", ...lines].join("\n"), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=verification-queue.csv",
        },
      })
    }
    return NextResponse.json({
      cases: await listPendingCases(),
      imports: await listImportHistory(),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
