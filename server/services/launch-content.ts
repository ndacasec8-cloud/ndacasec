import { and, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { announcements, events, resources } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const PAST_EVENTS = [
  {
    title: "Career fair 2025",
    description: "Employers met students and graduates on campus.",
    startsAt: "2025-03-12T09:00:00+01:00",
    location: "Main hall",
    organiser: "Career centre",
  },
  {
    title: "CV writing workshop 2025",
    description: "A practical session on structuring a CV for graduate roles.",
    startsAt: "2025-05-08T10:00:00+01:00",
    location: "Career centre",
    organiser: "Career centre",
  },
  {
    title: "Alumni panel 2025",
    description: "Graduates shared first-job experiences with current students.",
    startsAt: "2025-07-17T14:00:00+01:00",
    location: "Online",
    organiser: "Career centre",
  },
  {
    title: "Interview skills clinic 2025",
    description: "Mock interviews and feedback for final-year students.",
    startsAt: "2025-09-04T11:00:00+01:00",
    location: "Career centre",
    organiser: "Career centre",
  },
  {
    title: "Internship briefing 2025",
    description: "How to prepare applications for vacation internships.",
    startsAt: "2025-10-22T13:00:00+01:00",
    location: "Lecture theatre",
    organiser: "Career centre",
  },
  {
    title: "Graduate opportunities evening 2025",
    description: "An evening briefing on graduate schemes and further study.",
    startsAt: "2025-11-19T16:00:00+01:00",
    location: "Main hall",
    organiser: "Career centre",
  },
]

const RESOURCES = [
  {
    title: "Writing a clear CV",
    description: "A short guide to structure, evidence, and layout.",
    kind: "document" as const,
    externalUrl: "https://www.prospects.ac.uk/careers-advice/cvs-and-cover-letters",
    categorySlug: "cv",
  },
  {
    title: "Cover letter checklist",
    description: "What to include when you write to an employer.",
    kind: "document" as const,
    externalUrl: "https://www.prospects.ac.uk/careers-advice/cvs-and-cover-letters/cover-letters",
    categorySlug: "cv",
  },
  {
    title: "Interview preparation",
    description: "How to prepare answers and questions for an interview.",
    kind: "link" as const,
    externalUrl: "https://www.prospects.ac.uk/careers-advice/interview-tips",
    categorySlug: "interview",
  },
  {
    title: "Finding internships",
    description: "Where to look and how to apply for internship places.",
    kind: "link" as const,
    externalUrl: "https://www.prospects.ac.uk/jobs-and-work-experience/work-experience-and-internships",
    categorySlug: "internship",
  },
  {
    title: "Career planning",
    description: "Steps for choosing a path after study.",
    kind: "link" as const,
    externalUrl: "https://www.prospects.ac.uk/careers-advice/what-can-i-do-with-my-degree",
    categorySlug: "career-guide",
  },
  {
    title: "CV tips video",
    description: "A public video on presenting experience clearly.",
    kind: "video" as const,
    externalUrl: "https://www.youtube.com/watch?v=y8YH0Qbu5h4",
    categorySlug: "cv",
    speaker: "Career centre",
    duration: "8 min",
  },
  {
    title: "Interview practice video",
    description: "A public video on answering common interview questions.",
    kind: "video" as const,
    externalUrl: "https://www.youtube.com/watch?v=HG68Ymazo18",
    categorySlug: "interview",
    speaker: "Career centre",
    duration: "10 min",
  },
]

const upcomingStart = (daysAhead: number) => {
  const date = new Date()
  date.setDate(date.getDate() + daysAhead)
  date.setHours(10, 0, 0, 0)
  return date
}

export const seedLaunchContent = async (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Content not found")
  const db = getDb()
  let created = 0

  const [welcome] = await db
    .select()
    .from(announcements)
    .where(and(eq(announcements.title, "Welcome to the career portal"), eq(announcements.audience, "public")))
  if (!welcome) {
    await db.insert(announcements).values({
      title: "Welcome to the career portal",
      body: "Browse opportunities, events, and career resources. Sign in to apply, book counselling, and build a CV.",
      audience: "public",
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  for (const event of PAST_EVENTS) {
    const [existing] = await db.select().from(events).where(eq(events.title, event.title))
    if (existing) continue
    await db.insert(events).values({
      title: event.title,
      description: event.description,
      startsAt: new Date(event.startsAt),
      location: event.location,
      organiser: event.organiser,
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  const upcoming = [
    { title: "CV clinic drop-in", days: 14, location: "Career centre" },
    { title: "Employer networking hour", days: 28, location: "Main hall" },
    { title: "Interview practice session", days: 42, location: "Online" },
  ]
  for (const event of upcoming) {
    const [existing] = await db.select().from(events).where(eq(events.title, event.title))
    if (existing) continue
    const startsAt = upcomingStart(event.days)
    await db.insert(events).values({
      title: event.title,
      description: "An upcoming career-centre session for students and graduates.",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
      location: event.location,
      mode: event.location === "Online" ? "online" : "in_person",
      organiser: "Career centre",
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  for (const resource of RESOURCES) {
    const [existing] = await db.select().from(resources).where(eq(resources.title, resource.title))
    if (existing) continue
    await db.insert(resources).values({
      title: resource.title,
      description: resource.description,
      categorySlug: resource.categorySlug,
      kind: resource.kind,
      externalUrl: resource.externalUrl,
      speaker: resource.speaker ?? null,
      duration: resource.duration ?? null,
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "content.launch_seeded",
    entityType: "content",
    entityId: actor.id,
    newValue: { created },
  })
  return { created }
}
