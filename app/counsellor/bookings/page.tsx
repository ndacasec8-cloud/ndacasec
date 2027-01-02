import { requirePagePermission } from "@/server/auth/page-guards"
import { listOpenSlots, listStaffBookings, listStaffSlots } from "@/server/services/counselling"
import { BookingActions, PublishSlotForm } from "@/ui/counselling-forms"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CounsellorBookingsPage() {
  const session = await requirePagePermission("booking.manage")
  const [slots, bookings, openSlots] = await Promise.all([
    listStaffSlots(session.account),
    listStaffBookings(session.account),
    listOpenSlots(),
  ])
  return (
    <RoleShell title="Counselling calendar">
      <StudentAdminNav current="/counsellor/bookings" />
      <PublishSlotForm />
      <Table headers={["Slot", "Status"]}>
        {slots.map((slot) => (
          <tr key={slot.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{slot.startsAt.toISOString()}</td>
            <td className="px-3 py-3">{slot.status}</td>
          </tr>
        ))}
      </Table>
      <h2 className="mt-8 text-2xl font-semibold">Bookings</h2>
      <Table headers={["Person", "Purpose", "Status", "Starts", "Meeting", "Actions"]}>
        {bookings.map((booking) => (
          <tr key={booking.id} className="border-t border-[var(--color-border)] align-top">
            <td className="px-3 py-3">{booking.requesterName ?? booking.guestEmail ?? "Guest"}</td>
            <td className="px-3 py-3">
              <p>{booking.purpose}</p>
              {booking.details ? <p className="text-sm text-gray-600">{booking.details}</p> : null}
              {booking.staffNote ? <p className="text-sm text-gray-600">Note: {booking.staffNote}</p> : null}
            </td>
            <td className="px-3 py-3">{booking.status}</td>
            <td className="px-3 py-3">{booking.startsAt.toISOString().slice(0, 16).replace("T", " ")}</td>
            <td className="px-3 py-3 text-sm">{booking.meetingLink ?? "—"}</td>
            <td className="px-3 py-3">
              <BookingActions
                bookingId={booking.id}
                status={booking.status}
                openSlots={openSlots.map((slot) => ({
                  id: slot.id,
                  label: slot.startsAt.toISOString().slice(0, 16).replace("T", " "),
                }))}
              />
            </td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
