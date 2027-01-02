import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { manageCategories } from "@/server/services/opportunities"
import { getSetting, updateSetting } from "@/server/services/settings"

export const GET = async (request: Request) => {
  try {
    await requirePermission("categories.manage", request.headers)
    const kind = new URL(request.url).searchParams.get("kind") as
      | "opportunity"
      | "resource"
      | "event"
      | null
    const statusLabels = await getSetting("applicationStatusLabels")
    return NextResponse.json({
      rows: await manageCategories.list(kind ?? undefined),
      statusLabels,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("categories.manage", request.headers)
    const body = (await request.json()) as {
      name?: string
      slug?: string
      kind?: "opportunity" | "resource" | "event"
    }
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }
    const cleanSlug = (body.slug || body.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
    if (!cleanSlug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 })
    }
    const created = await manageCategories.add(
      body.name.trim(),
      cleanSlug,
      session.account,
      body.kind ?? "opportunity",
    )
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("categories.manage", request.headers)
    const body = (await request.json()) as {
      statusLabels?: Record<string, string>
      id?: string
      name?: string
      active?: boolean
    }
    if (body.id) {
      const updated = await manageCategories.update({
        id: body.id,
        name: body.name,
        active: body.active,
        actor: session.account,
      })
      return NextResponse.json(updated)
    }
    if (!body.statusLabels || typeof body.statusLabels !== "object") {
      return NextResponse.json({ error: "Status labels are required" }, { status: 400 })
    }
    await updateSetting({
      key: "applicationStatusLabels",
      value: body.statusLabels,
      actorAccountId: session.account.id,
      actorUserId: session.userId,
    })
    return NextResponse.json({ ok: true, statusLabels: body.statusLabels })
  } catch (error) {
    return handleRouteError(error)
  }
}
