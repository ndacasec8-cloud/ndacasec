import { NextResponse } from "next/server"
import { handleRouteError } from "@/server/http"
import { openResourceFile } from "@/server/services/content"

export const GET = async (
  _request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { id } = await context.params
    const file = await openResourceFile(id)
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": file.contentType,
        "content-disposition": `attachment; filename="${file.filename}"`,
        "cache-control": "private, no-store",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
