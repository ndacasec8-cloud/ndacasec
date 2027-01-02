import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnBookings } from "@/server/services/counselling"
import { getSetting } from "@/server/services/settings"
import { BookingRequestForm, StudentBookingActions } from "@/ui/counselling-forms"
import { Button } from "@/ui/button"
import { formatDateTime } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"

const canChangeBooking = (startsAt: Date | null, noticeHours: number) => {
  if (!startsAt) return true
  return startsAt.getTime() - new Date().getTime() >= noticeHours * 60 * 60 * 1000
}

const sessionLabel = (booking: {
  startsAt: Date | null
  preferredDate: string | null
  preferredTime: string | null
}) => {
  if (booking.startsAt) return formatDateTime(booking.startsAt)
  if (booking.preferredDate || booking.preferredTime) {
    return `Preferred: ${[booking.preferredDate, booking.preferredTime].filter(Boolean).join(" · ")}`
  }
  return "Time to be confirmed"
}

export default async function CounsellingPage() {
  const session = await requirePagePermission("booking.self")
  const alumniCounsellingEnabled = await getSetting("alumniCounsellingEnabled")
  if (session.account.role === "alumni" && !alumniCounsellingEnabled) {
    return (
      <RoleShell title="Appointments" description="Alumni counselling is not available right now.">
        <p className="rounded-[var(--radius)] border border-[var(--color-border)] p-6">
          Alumni counselling is turned off for this school. Contact the centre if you need support.
        </p>
        <Button href="/contact" variant="secondary" className="mt-4">
          Contact the centre
        </Button>
      </RoleShell>
    )
  }
  const [bookings, noticeHours] = await Promise.all([
    listOwnBookings(session.account),
    getSetting("counsellingNoticeHours"),
  ])
  return (
    <RoleShell title="Appointments" description="Request a counselling session and track your bookings.">
      <BookingRequestForm
        mode="self"
        fullName={session.account.fullName}
        email={session.account.email}
      />
      <h2 className="mt-2 text-2xl font-semibold">Your bookings</h2>
      <div className="mt-4 space-y-3">
        {bookings.length === 0 ? (
          <p className="type-help">No bookings yet. Submit a request above.</p>
        ) : (
          bookings.map((booking) => (
            <article key={booking.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{booking.purpose}</p>
                <StatusBadge status={booking.status} />
              </div>
              <p className="type-help">{sessionLabel(booking)}</p>
              {booking.providerName ? <p className="type-help">Counsellor: {booking.providerName}</p> : null}
              {booking.meetingLink ? <p className="type-help">Meeting: {booking.meetingLink}</p> : null}
              <StudentBookingActions
                bookingId={booking.id}
                status={booking.status}
                startsAt={booking.startsAt ? booking.startsAt.toISOString() : null}
                noticeHours={Number(noticeHours)}
                canChange={canChangeBooking(booking.startsAt, Number(noticeHours))}
                preferredDate={booking.preferredDate}
                preferredTime={booking.preferredTime}
              />
            </article>
          ))
        )}
      </div>
    </RoleShell>
  )
}
