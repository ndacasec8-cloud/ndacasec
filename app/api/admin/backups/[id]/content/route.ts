import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { readBackupFile } from "@/server/services/backups"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("settings.write", request.headers)
    const { id } = await context.params
    const file = await readBackupFile({ actor: session.account, id })
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": "application/sql",
        "content-disposition": `attachment; filename="${file.filename}"`,
        "cache-control": "private, no-store",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
