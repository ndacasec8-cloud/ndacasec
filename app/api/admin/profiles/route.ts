import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { searchProfiles } from "@/server/services/profiles"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    const url = new URL(request.url)
    return NextResponse.json(
      await searchProfiles({
        query: url.searchParams.get("query") ?? undefined,
        department: url.searchParams.get("department") ?? undefined,
        level: url.searchParams.get("level") ?? undefined,
        graduationYear: url.searchParams.get("graduationYear")
          ? Number(url.searchParams.get("graduationYear"))
          : undefined,
        status: url.searchParams.get("status") ?? undefined,
        maxCompleteness: url.searchParams.get("maxCompleteness")
          ? Number(url.searchParams.get("maxCompleteness"))
          : undefined,
        page: Number(url.searchParams.get("page") ?? "1"),
        pageSize: Number(url.searchParams.get("pageSize") ?? "20"),
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
