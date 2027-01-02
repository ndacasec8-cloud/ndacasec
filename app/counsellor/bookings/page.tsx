import { requirePagePermission } from "@/server/auth/page-guards"
import { listStaffBookings, listStaffSlots } from "@/server/services/counselling"
import { PublishSlotForm, ReviewBookingForm } from "@/ui/counselling-forms"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CounsellorBookingsPage() {
  const session = await requirePagePermission("booking.manage")
  const [slots, bookings] = await Promise.all([
    listStaffSlots(session.account),
    listStaffBookings(session.account),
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
      <Table headers={["Purpose", "Status", "Starts", "Decision"]}>
        {bookings.map((booking) => (
          <tr key={booking.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{booking.purpose}</td>
            <td className="px-3 py-3">{booking.status}</td>
            <td className="px-3 py-3">{booking.startsAt.toISOString()}</td>
            <td className="px-3 py-3">
              {booking.status === "pending" ? <ReviewBookingForm bookingId={booking.id} /> : "—"}
            </td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
