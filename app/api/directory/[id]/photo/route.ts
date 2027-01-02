import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { openDirectoryPhoto } from "@/server/services/alumni-connect"

export const GET = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const file = await openDirectoryPhoto(session.account, id)
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": file.contentType,
        "cache-control": "private, max-age=60",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
