import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { isCentreAdmin } from "@/server/auth/roles"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listConnectionsForStaff,
  listOwnConnections,
  moderateConnection,
  requestConnection,
} from "@/server/services/alumni-connect"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (isCentreAdmin(session.account.role)) {
      return NextResponse.json({ rows: await listConnectionsForStaff(session.account) })
    }
    return NextResponse.json(await listOwnConnections(session.account))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as {
      addresseeAccountId?: string
      message?: string
      connectionId?: string
      action?: "remove" | "block"
    }
    if (body.connectionId && body.action && isCentreAdmin(session.account.role)) {
      return NextResponse.json(
        await moderateConnection({
          actor: session.account,
          connectionId: body.connectionId,
          action: body.action,
        }),
      )
    }
    if (!body.addresseeAccountId) throw new Error("Directory not found")
    return NextResponse.json(
      await requestConnection({
        account: session.account,
        addresseeAccountId: body.addresseeAccountId,
        message: body.message,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
