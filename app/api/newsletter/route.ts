import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { subscribeNewsletter } from "@/server/services/newsletter"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { email?: string; consent?: boolean; website?: string }
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    return NextResponse.json(
      await subscribeNewsletter({
        email: body.email ?? "",
        consent: Boolean(body.consent),
        website: body.website,
        ip: forwarded || "unknown",
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
