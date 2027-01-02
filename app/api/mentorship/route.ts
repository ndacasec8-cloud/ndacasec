import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { isCentreAdmin } from "@/server/auth/roles"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  cancelMentorship,
  getOwnMentorProfile,
  listMentorshipForStaff,
  listMyMentorship,
  moderateMentor,
  requestMentorship,
  respondToMentorship,
  saveMentorProfile,
  searchMentors,
} from "@/server/services/mentorship"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    const url = new URL(request.url)
    if (url.searchParams.get("mine") === "1") {
      return NextResponse.json({
        profile: await getOwnMentorProfile(session.account),
        lists: await listMyMentorship(session.account),
      })
    }
    if (isCentreAdmin(session.account.role) && url.searchParams.get("staff") === "1") {
      return NextResponse.json(await listMentorshipForStaff(session.account))
    }
    return NextResponse.json({
      rows: await searchMentors({
        viewer: session.account,
        query: url.searchParams.get("query") ?? undefined,
        expertise: url.searchParams.get("expertise") ?? undefined,
        industry: url.searchParams.get("industry") ?? undefined,
        availability: url.searchParams.get("availability") ?? undefined,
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
      mentorAccountId?: string
      goal?: string
      message?: string
      requestId?: string
      decision?: "accepted" | "declined" | "cancel"
      note?: string
      scheduledAt?: string
      offering?: boolean
      expertise?: string[]
      industry?: string
      availability?: "available" | "limited" | "not_available"
      capacity?: number
      preferredMode?: "online" | "in_person" | "either"
      bio?: string
      moderateAccountId?: string
      action?: "hide" | "show" | "remove"
    }
    if (body.moderateAccountId && body.action && isCentreAdmin(session.account.role)) {
      return NextResponse.json(
        await moderateMentor({ actor: session.account, accountId: body.moderateAccountId, action: body.action }),
      )
    }
    if (body.offering !== undefined) {
      return NextResponse.json(
        await saveMentorProfile({
          account: session.account,
          offering: Boolean(body.offering),
          expertise: body.expertise ?? [],
          industry: body.industry,
          availability: body.availability ?? "not_available",
          capacity: Number(body.capacity ?? 3),
          preferredMode: body.preferredMode ?? "either",
          bio: body.bio,
        }),
      )
    }
    if (body.requestId && body.decision === "cancel") {
      return NextResponse.json(await cancelMentorship(session.account, body.requestId))
    }
    if (body.requestId && (body.decision === "accepted" || body.decision === "declined")) {
      return NextResponse.json(
        await respondToMentorship({
          account: session.account,
          requestId: body.requestId,
          decision: body.decision,
          note: body.note,
          scheduledAt: body.scheduledAt,
        }),
      )
    }
    if (!body.mentorAccountId) throw new Error("Mentoring request not found")
    return NextResponse.json(
      await requestMentorship({
        account: session.account,
        mentorAccountId: body.mentorAccountId,
        goal: body.goal ?? "",
        message: body.message ?? "",
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
