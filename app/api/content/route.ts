import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  getPublishedPage,
  listAdminPages,
  listAnnouncements,
  saveAnnouncement,
  saveContentPage,
} from "@/server/services/content"

export const GET = async (request: Request) => {
  try {
    const url = new URL(request.url)
    const slug = url.searchParams.get("slug")
    if (slug) return NextResponse.json({ page: await getPublishedPage(slug) })
    if (url.searchParams.get("admin") === "1") {
      const session = await requirePermission("content.manage", request.headers)
      return NextResponse.json({ rows: await listAdminPages(session.account) })
    }
    return NextResponse.json({
      rows: await listAnnouncements(url.searchParams.get("audience") ?? undefined),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as {
      kind?: "page" | "announcement"
      id?: string
      slug?: string
      title?: string
      body?: string
      audience?: string
      linkUrl?: string
      status?: "draft" | "published" | "archived"
    }
    if (body.kind === "page" && body.slug && body.title && body.body) {
      const status =
        body.status === "draft" || body.status === "archived" ? body.status : "published"
      return NextResponse.json(
        await saveContentPage({
          actor: session.account,
          id: body.id,
          slug: body.slug,
          title: body.title,
          body: body.body,
          status,
        }),
        { status: body.id ? 200 : 201 },
      )
    }
    if (body.kind === "announcement" && body.title && body.body && body.audience) {
      return NextResponse.json(
        await saveAnnouncement({
          actor: session.account,
          id: body.id,
          title: body.title,
          body: body.body,
          audience: body.audience,
          linkUrl: body.linkUrl,
          status: body.status === "draft" || body.status === "archived" ? body.status : "published",
        }),
        { status: body.id ? 200 : 201 },
      )
    }
    return NextResponse.json({ error: "Content details are required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
