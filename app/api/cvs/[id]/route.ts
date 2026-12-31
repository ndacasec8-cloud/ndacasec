import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  attachDefaultCvToProfile,
  exportCvPdf,
  getOwnCv,
  setDefaultCv,
  updateCv,
  type CvSections,
} from "@/server/services/cvs"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("cv.self", request.headers)
    const { id } = await context.params
    return NextResponse.json(await getOwnCv(session.account, id))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("cv.self", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "update" | "default" | "export" | "attach"
      title?: string
      template?: string
      sections?: CvSections
    }
    if (body.action === "default") {
      return NextResponse.json(await setDefaultCv(session.account, id))
    }
    if (body.action === "export") {
      return NextResponse.json(await exportCvPdf(session.account, id))
    }
    if (body.action === "attach") {
      return NextResponse.json(await attachDefaultCvToProfile(session.account))
    }
    return NextResponse.json(
      await updateCv({
        account: session.account,
        cvId: id,
        title: body.title,
        template: body.template,
        sections: body.sections,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
