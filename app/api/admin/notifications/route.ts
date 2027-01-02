import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listDeliveryLog,
  listNotificationEvents,
  retryFailedDelivery,
  saveNotificationEventChannels,
} from "@/server/services/notifications"
import {
  listEmailTemplates,
  resetEmailTemplate,
  saveEmailTemplate,
} from "@/server/services/notification-templates"
import { getPublishedDocument } from "@/server/services/overlay"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("content.manage", request.headers)
    const url = new URL(request.url)
    const page = Number(url.searchParams.get("page") ?? "1")
    const [overlay, delivery, templates, events] = await Promise.all([
      getPublishedDocument(),
      listDeliveryLog({
        actor: session.account,
        status: url.searchParams.get("status") ?? undefined,
        page: Number.isInteger(page) ? page : 1,
      }),
      listEmailTemplates(),
      listNotificationEvents(),
    ])
    return NextResponse.json({
      events,
      templates,
      senderName: overlay.email.senderName,
      supportEmail: overlay.email.supportEmail,
      delivery,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const body = (await request.json()) as {
      kind?: "template" | "event" | "retry" | "template_reset"
      id?: string
      eventType?: string
      subject?: string
      body?: string
      portalEnabled?: boolean
      emailEnabled?: boolean
    }
    if (body.kind === "template" && body.id && body.subject != null && body.body != null) {
      return NextResponse.json(
        await saveEmailTemplate({
          actor: session.account,
          id: body.id,
          subject: body.subject,
          body: body.body,
        }),
      )
    }
    if (body.kind === "template_reset" && body.id) {
      return NextResponse.json(await resetEmailTemplate({ actor: session.account, id: body.id }))
    }
    if (
      body.kind === "event" &&
      body.eventType &&
      body.portalEnabled != null &&
      body.emailEnabled != null
    ) {
      return NextResponse.json(
        await saveNotificationEventChannels({
          actor: session.account,
          eventType: body.eventType,
          portalEnabled: body.portalEnabled,
          emailEnabled: body.emailEnabled,
        }),
      )
    }
    if (body.kind === "retry" && body.id) {
      return NextResponse.json(await retryFailedDelivery({ actor: session.account, id: body.id }))
    }
    return NextResponse.json({ error: "Notification update is incomplete" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
