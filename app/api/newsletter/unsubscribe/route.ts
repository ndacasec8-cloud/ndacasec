import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { unsubscribeNewsletter } from "@/server/services/newsletter"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { token?: string }
    return NextResponse.json(await unsubscribeNewsletter(body.token ?? ""))
  } catch (error) {
    return handleRouteError(error)
  }
}
