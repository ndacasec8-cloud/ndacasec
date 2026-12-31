import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { searchEmployers } from "@/server/services/employers"

export const GET = async (request: Request) => {
  try {
    await requirePermission("employers.manage", request.headers)
    const url = new URL(request.url)
    return NextResponse.json(
      await searchEmployers({
        query: url.searchParams.get("query") ?? undefined,
        status: url.searchParams.get("status") ?? undefined,
        industry: url.searchParams.get("industry") ?? undefined,
        page: Number(url.searchParams.get("page") ?? "1"),
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
