import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { exportProfilesCsv, searchProfiles } from "@/server/services/profiles"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    const url = new URL(request.url)
    const filters = {
      query: url.searchParams.get("query") ?? undefined,
      faculty: url.searchParams.get("faculty") ?? undefined,
      department: url.searchParams.get("department") ?? undefined,
      level: url.searchParams.get("level") ?? undefined,
      graduationYear: url.searchParams.get("graduationYear")
        ? Number(url.searchParams.get("graduationYear"))
        : undefined,
      status: url.searchParams.get("status") ?? undefined,
      verification: url.searchParams.get("verification") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      academicStatus: url.searchParams.get("academicStatus") ?? undefined,
      maxCompleteness: url.searchParams.get("maxCompleteness")
        ? Number(url.searchParams.get("maxCompleteness"))
        : undefined,
      page: Number(url.searchParams.get("page") ?? "1"),
      pageSize: Number(url.searchParams.get("pageSize") ?? "20"),
    }
    if (url.searchParams.get("format") === "csv") {
      const csv = await exportProfilesCsv(filters)
      return new NextResponse(csv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=students-and-graduates.csv",
        },
      })
    }
    return NextResponse.json(await searchProfiles(filters))
  } catch (error) {
    return handleRouteError(error)
  }
}
