import Link from "next/link"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listOpenSlots } from "@/server/services/counselling"
import { getSetting } from "@/server/services/settings"
import { alumniConnectStats, listPublishedStories } from "@/server/services/stories"
import { GuestBookingForm } from "@/ui/guest-booking-form"
import { PublicShell } from "@/ui/public-shell"

const THRESHOLD = 10

export default async function AlumniConnectPage() {
  const school = await getLiveSchoolConfig()
  const stats = await alumniConnectStats().catch(() => ({ alumni: 0, directory: 0, employers: 0, employed: 0 }))
  const stories = await listPublishedStories().catch(() => [])
  const guestEnabled = Boolean(await getSetting("guestCounsellingEnabled").catch(() => false))
  const slots = guestEnabled ? await listOpenSlots().catch(() => []) : []
  const bands = [
    { label: "Alumni", value: stats.alumni },
    { label: "Directory", value: stats.directory },
    { label: "Employers", value: stats.employers },
    { label: "Outcomes recorded", value: stats.employed },
  ].filter((item) => item.value >= THRESHOLD)

  return (
    <PublicShell banner={{ title: "Alumni Connect", crumb: "Alumni Connect" }}>
      <h2 className="text-4xl font-black">Stay connected with {school.centreName}</h2>
      <p className="mt-4 max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Alumni can update a graduate profile, join the directory, report outcomes, and offer mentoring.
      </p>
      {bands.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bands.map((item) => (
            <div key={item.label} className="rounded-2xl border border-[var(--color-border)] p-6 text-center">
              <p className="text-3xl font-black">{item.value}</p>
              <p className="type-help">{item.label}</p>
            </div>
          ))}
        </div>
      ) : null}
      {stories.length > 0 ? (
        <section className="mt-10">
          <h3 className="text-2xl font-semibold">Success stories</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {stories.map((story) => (
              <blockquote key={story.id} className="rounded-2xl border border-[var(--color-border)] p-5">
                <p>{story.quote}</p>
                <footer className="mt-2 type-help">{story.attribution}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-6 font-bold text-white">
          Login
        </Link>
        <Link href="/register" className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-primary)] px-6 font-bold text-[var(--color-primary)]">
          Join {school.shortName}
        </Link>
        <Link href="/directory" className="inline-flex min-h-11 items-center font-semibold text-[var(--color-link)] underline">
          Request mentoring
        </Link>
      </div>
      {guestEnabled ? (
        <section className="mt-10">
          <h3 className="text-2xl font-semibold">Request counselling</h3>
          <div className="mt-4">
            <GuestBookingForm
              slots={slots.map((slot) => ({
                id: slot.id,
                startsAt: slot.startsAt.toISOString(),
                counsellorName: slot.counsellorName,
                mode: slot.mode,
              }))}
            />
          </div>
        </section>
      ) : null}
    </PublicShell>
  )
}
