import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { readAvatar } from "@/server/services/avatars"

export const GET = async (
  request: Request,
  context: { params: Promise<{ accountId: string; size: string }> },
) => {
  try {
    await requireSession(request.headers)
    const { accountId, size } = await context.params
    const parsed = size === "128" ? 128 : size === "512" ? 512 : null
    if (!parsed) throw new Error("Account not found")
    const file = await readAvatar(accountId, parsed)
    if (!file) return new NextResponse(null, { status: 404 })
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=31536000, immutable",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
