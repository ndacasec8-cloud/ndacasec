import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  exportNewsletterCsv,
  listNewsletterIssues,
  listNewsletterSubscribers,
  saveNewsletterIssue,
  sendNewsletterIssue,
  testSendNewsletterIssue,
} from "@/server/services/newsletter"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("content.manage", request.headers)
    const url = new URL(request.url)
    if (url.searchParams.get("format") === "csv") {
      return new NextResponse(await exportNewsletterCsv(session.account), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=newsletter-subscribers.csv",
        },
      })
    }
    if (url.searchParams.get("issues") === "1") {
      return NextResponse.json({ rows: await listNewsletterIssues(session.account) })
    }
    return NextResponse.json({ rows: await listNewsletterSubscribers() })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as {
      action?: "save" | "test" | "send"
      id?: string
      subject?: string
      body?: string
    }
    if (body.action === "test" && body.id) {
      return NextResponse.json(await testSendNewsletterIssue({ actor: session.account, id: body.id }))
    }
    if (body.action === "send" && body.id) {
      return NextResponse.json(await sendNewsletterIssue({ actor: session.account, id: body.id }))
    }
    return NextResponse.json(
      await saveNewsletterIssue({
        actor: session.account,
        id: body.id,
        subject: body.subject ?? "",
        body: body.body ?? "",
      }),
      { status: body.id ? 200 : 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
