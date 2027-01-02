import { requirePagePermission } from "@/server/auth/page-guards"
import { listOpenSlots, listOwnBookings } from "@/server/services/counselling"
import { getSetting } from "@/server/services/settings"
import { BookSlotForm, StudentBookingActions } from "@/ui/counselling-forms"
import { Button } from "@/ui/button"
import { formatDateTime, formatDay, formatTime } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"

const canChangeBooking = (startsAt: Date, noticeHours: number) =>
  startsAt.getTime() - new Date().getTime() >= noticeHours * 60 * 60 * 1000

export default async function CounsellingPage() {
  const session = await requirePagePermission("booking.self")
  const alumniCounsellingEnabled = await getSetting("alumniCounsellingEnabled")
  if (session.account.role === "alumni" && !alumniCounsellingEnabled) {
    return (
      <RoleShell title="Counselling" description="Alumni counselling is not available right now.">
        <p className="rounded-[var(--radius)] border border-[var(--color-border)] p-6">
          Alumni counselling is turned off for this school. Contact the centre if you need support.
        </p>
        <Button href="/contact" variant="secondary" className="mt-4">
          Contact the centre
        </Button>
      </RoleShell>
    )
  }
  const [slots, bookings, noticeHours] = await Promise.all([
    listOpenSlots(),
    listOwnBookings(session.account),
    getSetting("counsellingNoticeHours"),
  ])
  const grouped = new Map<string, typeof slots>()
  for (const slot of slots) {
    const key = formatDay(slot.startsAt)
    grouped.set(key, [...(grouped.get(key) ?? []), slot])
  }
  return (
    <RoleShell title="Counselling" description="Book a counselling slot or review your upcoming sessions.">
      {slots.length === 0 ? (
        <p className="rounded-[var(--radius)] border border-[var(--color-border)] p-6">
          No open slots. Check back or{" "}
          <a href="/contact" className="underline">
            contact the centre
          </a>
          .
        </p>
      ) : (
        <div className="space-y-6">
          {[...grouped.entries()].map(([day, daySlots]) => (
            <section key={day}>
              <h2 className="text-xl font-semibold">{day}</h2>
              <div className="mt-3 grid gap-4">
                {daySlots.map((slot) => (
                  <article key={slot.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
                    <p className="font-medium">
                      {formatTime(slot.startsAt)} – {formatTime(slot.endsAt)}
                    </p>
                    <p className="type-help">
                      {slot.counsellorName} · {slot.mode === "online" ? "Online" : "In person"}
                      {slot.locationOrLink ? ` · ${slot.locationOrLink}` : ""}
                    </p>
                    <div className="mt-3">
                      <BookSlotForm slotId={slot.id} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <h2 className="mt-8 text-2xl font-semibold">Your bookings</h2>
      <div className="mt-4 space-y-3">
        {bookings.length === 0 ? (
          <p className="type-help">
            No bookings yet.{" "}
            {slots.length > 0 ? "Choose an open slot above." : (
              <a href="/contact" className="underline">
                Ask the centre when slots open
              </a>
            )}
          </p>
        ) : (
          bookings.map((booking) => (
            <article key={booking.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{booking.purpose}</p>
                <StatusBadge status={booking.status} />
              </div>
              <p className="type-help">{formatDateTime(booking.startsAt)}</p>
              <StudentBookingActions
                bookingId={booking.id}
                status={booking.status}
                startsAt={booking.startsAt.toISOString()}
                noticeHours={Number(noticeHours)}
                canChange={canChangeBooking(booking.startsAt, Number(noticeHours))}
                openSlots={slots.map((slot) => ({ id: slot.id, label: formatDateTime(slot.startsAt) }))}
              />
            </article>
          ))
        )}
      </div>
    </RoleShell>
  )
}
