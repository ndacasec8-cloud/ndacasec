import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { closeEnquiry, listEnquiries, replyToEnquiry } from "@/server/services/enquiries"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("content.manage", request.headers)
    const url = new URL(request.url)
    const page = Number(url.searchParams.get("page") ?? "1")
    return NextResponse.json(
      await listEnquiries({
        actor: session.account,
        status: url.searchParams.get("status") ?? undefined,
        page: Number.isInteger(page) ? page : 1,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as { id?: string; reply?: string }
    if (!body.id) return NextResponse.json({ error: "Enquiry details are required" }, { status: 400 })
    if (body.reply) {
      return NextResponse.json(await replyToEnquiry({ actor: session.account, id: body.id, body: body.reply }))
    }
    return NextResponse.json(await closeEnquiry({ actor: session.account, id: body.id }))
  } catch (error) {
    return handleRouteError(error)
  }
}
