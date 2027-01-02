import { NextResponse } from "next/server"
import { requirePermission, requireRole } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { importMigrationCsv, MIGRATION_TEMPLATES } from "@/server/services/migration"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    await requireRole(["casec_admin", "system_admin"], request.headers)
    const kind = new URL(request.url).searchParams.get("kind") as keyof typeof MIGRATION_TEMPLATES
    if (!kind || !(kind in MIGRATION_TEMPLATES)) {
      return NextResponse.json({ templates: MIGRATION_TEMPLATES })
    }
    return new NextResponse(`${MIGRATION_TEMPLATES[kind]}\n`, {
      headers: { "content-type": "text/csv; charset=utf-8" },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    await requireRole(["casec_admin", "system_admin"], request.headers)
    const body = (await request.json()) as {
      kind?: keyof typeof MIGRATION_TEMPLATES
      csv?: string
    }
    if (!body.kind || !body.csv) {
      return NextResponse.json({ error: "Import kind and CSV are required" }, { status: 400 })
    }
    return NextResponse.json(
      await importMigrationCsv({
        actor: session.account,
        kind: body.kind,
        csv: body.csv,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
