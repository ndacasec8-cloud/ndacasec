import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { isCentreAdmin } from "@/server/auth/roles"
import {
  moderateDirectory,
  searchDirectory,
  updateDirectoryPreference,
} from "@/server/services/alumni-campus"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (
      session.account.role !== "student" &&
      session.account.role !== "alumni" &&
      !isCentreAdmin(session.account.role)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    const url = new URL(request.url)
    return NextResponse.json({
      rows: await searchDirectory({
        viewer: session.account,
        query: url.searchParams.get("query") ?? undefined,
        department: url.searchParams.get("department") ?? undefined,
        graduationYear: url.searchParams.get("graduationYear")
          ? Number(url.searchParams.get("graduationYear"))
          : undefined,
        employer: url.searchParams.get("employer") ?? undefined,
        industry: url.searchParams.get("industry") ?? undefined,
        jobType: url.searchParams.get("jobType") ?? undefined,
        faculty: url.searchParams.get("faculty") ?? undefined,
      }),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as {
      optedIn?: boolean
      visibleFields?: string[]
      allowContact?: boolean
      mentoringAvailable?: boolean
      sector?: string
      moderateAccountId?: string
      hidden?: boolean
    }
    if (body.moderateAccountId != null && session.permissions.includes("users.manage")) {
      return NextResponse.json(
        await moderateDirectory({
          actor: session.account,
          accountId: body.moderateAccountId,
          hidden: Boolean(body.hidden),
        }),
      )
    }
    await requirePermission("directory.self", request.headers)
    return NextResponse.json(
      await updateDirectoryPreference({
        account: session.account,
        optedIn: Boolean(body.optedIn),
        visibleFields: body.visibleFields,
        allowContact: body.allowContact,
        mentoringAvailable: body.mentoringAvailable,
        sector: body.sector,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
