import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { setImportedPassword } from "@/server/services/migration"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { token?: string; password?: string }
    if (!body.token || !body.password) {
      return NextResponse.json({ error: "Token and password are required" }, { status: 400 })
    }
    return NextResponse.json(await setImportedPassword(body.token, body.password))
  } catch (error) {
    return handleRouteError(error)
  }
}
