import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { importVerificationList, listTemplate } from "@/server/services/verification"

export const GET = async (request: Request) => {
  try {
    await requirePermission("users.manage", request.headers)
    const kind = new URL(request.url).searchParams.get("kind") === "alumni" ? "alumni" : "student"
    return new NextResponse(listTemplate(kind), {
      headers: {
        "content-type": "text/csv",
        "content-disposition": `attachment; filename="${kind}-list-template.csv"`,
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const body = (await request.json()) as { kind?: "student" | "alumni"; csv?: string }
    if (!body.csv || (body.kind !== "student" && body.kind !== "alumni")) {
      return NextResponse.json({ error: "CSV content and list kind are required" }, { status: 400 })
    }
    const result = await importVerificationList({
      kind: body.kind,
      csv: body.csv,
      actor: session.account,
    })
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
