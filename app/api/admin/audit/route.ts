import { NextResponse } from "next/server"
import { isActionGroup } from "@/server/audit/labels"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { listAuditEntries } from "@/server/services/audit"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { pageParam, textParam } from "@/ui/query"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("audit.read", request.headers)
    const params = Object.fromEntries(new URL(request.url).searchParams)
    const group = textParam(params, "group")
    const { roleLabels } = await getLiveSchoolConfig()
    return NextResponse.json(
      await listAuditEntries({
        person: textParam(params, "person"),
        group: isActionGroup(group) ? group : undefined,
        from: textParam(params, "from"),
        to: textParam(params, "to"),
        page: pageParam(params),
        permissions: session.permissions,
        roleLabels,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
