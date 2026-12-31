import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { manageCategories } from "@/server/services/opportunities"

export const GET = async (request: Request) => {
  try {
    await requirePermission("categories.manage", request.headers)
    return NextResponse.json({ rows: await manageCategories.list() })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("categories.manage", request.headers)
    const body = (await request.json()) as { name?: string; slug?: string }
    if (!body.name || !body.slug) {
      return NextResponse.json({ error: "Name and slug are required" }, { status: 400 })
    }
    await manageCategories.add(body.name, body.slug, session.account)
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
