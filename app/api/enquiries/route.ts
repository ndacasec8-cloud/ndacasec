import { NextResponse } from "next/server"
import { getPortalSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { followUpEnquiry, listOwnEnquiries, submitEnquiry } from "@/server/services/enquiries"

export const GET = async (request: Request) => {
  try {
    const session = await getPortalSession(request.headers)
    if (!session) return NextResponse.json({ rows: [] })
    return NextResponse.json({ rows: await listOwnEnquiries(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as {
      name?: string
      email?: string
      subject?: string
      message?: string
      website?: string
    }
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    const session = await getPortalSession(request.headers)
    return NextResponse.json(
      await submitEnquiry({
        name: body.name ?? session?.account.fullName ?? "",
        email: body.email ?? session?.account.email ?? "",
        subject: body.subject ?? "",
        message: body.message ?? "",
        website: body.website,
        ip: forwarded || "unknown",
        accountId: session?.account.id,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
