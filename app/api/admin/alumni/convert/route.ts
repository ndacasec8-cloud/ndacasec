import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { convertStudentToAlumni } from "@/server/services/alumni-campus"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const body = (await request.json()) as { accountId?: string; graduationYear?: number }
    if (!body.accountId || !body.graduationYear) {
      return NextResponse.json({ error: "Account and graduation year are required" }, { status: 400 })
    }
    return NextResponse.json(
      await convertStudentToAlumni({
        actor: session.account,
        accountId: body.accountId,
        graduationYear: body.graduationYear,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
