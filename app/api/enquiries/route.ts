import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { submitEnquiry } from "@/server/services/enquiries"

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
    return NextResponse.json(
      await submitEnquiry({
        name: body.name ?? "",
        email: body.email ?? "",
        subject: body.subject ?? "",
        message: body.message ?? "",
        website: body.website,
        ip: forwarded || "unknown",
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
