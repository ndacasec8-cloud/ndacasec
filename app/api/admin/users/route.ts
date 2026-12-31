import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { searchAccounts } from "@/server/services/account-admin"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    const url = new URL(request.url)
    const result = await searchAccounts({
      query: url.searchParams.get("query") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      page: Number(url.searchParams.get("page") ?? "1"),
      pageSize: Number(url.searchParams.get("pageSize") ?? "20"),
    })
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
