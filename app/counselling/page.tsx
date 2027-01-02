import { requirePagePermission } from "@/server/auth/page-guards"
import { listOpenSlots, listOwnBookings } from "@/server/services/counselling"
import { BookSlotForm } from "@/ui/counselling-forms"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CounsellingPage() {
  const session = await requirePagePermission("booking.self")
  const [slots, bookings] = await Promise.all([
    listOpenSlots(),
    listOwnBookings(session.account),
  ])
  return (
    <RoleShell
      title="Counselling"
      description="Book a counselling slot or review your upcoming sessions."
    >
      <h2 className="text-2xl font-semibold">Open slots</h2>
      <Table headers={["Starts", "Ends", "Book"]}>
        {slots.map((slot) => (
          <tr key={slot.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{slot.startsAt.toISOString()}</td>
            <td className="px-3 py-3">{slot.endsAt.toISOString()}</td>
            <td className="px-3 py-3">
              <BookSlotForm slotId={slot.id} />
            </td>
          </tr>
        ))}
      </Table>
      <h2 className="mt-8 text-2xl font-semibold">Your bookings</h2>
      <Table headers={["Purpose", "Status", "Starts"]}>
        {bookings.map((booking) => (
          <tr key={booking.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{booking.purpose}</td>
            <td className="px-3 py-3">{booking.status}</td>
            <td className="px-3 py-3">{booking.startsAt.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
