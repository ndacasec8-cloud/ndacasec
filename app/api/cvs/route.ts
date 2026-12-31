import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { createCv, listOwnCvs, type CvSections } from "@/server/services/cvs"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("cv.self", request.headers)
    return NextResponse.json({ rows: await listOwnCvs(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("cv.self", request.headers)
    const body = (await request.json()) as {
      title?: string
      template?: string
      sections?: CvSections
    }
    if (!body.title || !body.template) {
      return NextResponse.json({ error: "Title and template are required" }, { status: 400 })
    }
    return NextResponse.json(
      await createCv({
        account: session.account,
        title: body.title,
        template: body.template,
        sections: body.sections,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
