import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listAdminStories, saveSuccessStory, updateSuccessStory } from "@/server/services/stories"

const asStoryStatus = (value: unknown): "draft" | "published" | "archived" | undefined => {
  if (value === "draft" || value === "published" || value === "archived") return value
  return undefined
}

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("content.manage", request.headers)
    return NextResponse.json({ rows: await listAdminStories(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as {
      quote?: string
      attribution?: string
      consent?: boolean
      status?: string
    }
    return NextResponse.json(
      await saveSuccessStory({
        actor: session.account,
        quote: body.quote ?? "",
        attribution: body.attribution ?? "",
        consent: Boolean(body.consent),
        status: asStoryStatus(body.status) ?? "draft",
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as {
      id?: string
      quote?: string
      attribution?: string
      consent?: boolean
      status?: string
    }
    if (!body.id) return NextResponse.json({ error: "Story details are required" }, { status: 400 })
    const status = asStoryStatus(body.status)
    if (body.status && !status) {
      return NextResponse.json({ error: "Story status is invalid" }, { status: 400 })
    }
    return NextResponse.json(
      await updateSuccessStory({
        actor: session.account,
        id: body.id,
        quote: body.quote,
        attribution: body.attribution,
        consent: body.consent,
        status,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
