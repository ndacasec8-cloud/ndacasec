import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listBackups, runDatabaseBackup } from "@/server/services/backups"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("settings.write", request.headers)
    return NextResponse.json({ rows: await listBackups(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("settings.write", request.headers)
    return NextResponse.json(await runDatabaseBackup({ actor: session.account }), { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
