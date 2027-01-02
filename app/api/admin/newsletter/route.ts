import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { exportNewsletterCsv, listNewsletterSubscribers } from "@/server/services/newsletter"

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
    return NextResponse.json({ rows: await listNewsletterSubscribers() })
  } catch (error) {
    return handleRouteError(error)
  }
}
