import { requirePagePermission } from "@/server/auth/page-guards"
import { listOpenSlots, listStaffBookings, listStaffSlots } from "@/server/services/counselling"
import { BookingActions, PublishSlotForm } from "@/ui/counselling-forms"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

const PATH = "/counsellor/bookings"

export default async function CounsellorBookingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("booking.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const [slots, bookings, openSlots] = await Promise.all([
    listStaffSlots(session.account),
    listStaffBookings(session.account, filters),
    listOpenSlots(),
  ])
  return (
    <RoleShell
      title="Counselling calendar"
      description="Approve, decline, or update counselling bookings."
    >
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
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search bookings..."
        values={filters}
        resultCount={bookings.length}
        resultLabel="bookings"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rescheduled", label: "Rescheduled" },
              { value: "rejected", label: "Rejected" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
            ],
          },
        ]}
      />
      <Table headers={["Person", "Purpose", "Status", "Starts", "Meeting", "Actions"]}>
        {bookings.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-6 text-center type-help">
              No bookings match these filters.
            </td>
          </tr>
        ) : (
          bookings.map((booking) => (
            <tr key={booking.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3">{booking.requesterName ?? booking.guestEmail ?? "Guest"}</td>
              <td className="px-3 py-3">
                <p>{booking.purpose}</p>
                {booking.details ? <p className="type-help">{booking.details}</p> : null}
                {booking.staffNote ? <p className="type-help">Note: {booking.staffNote}</p> : null}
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
          ))
        )}
      </Table>
    </RoleShell>
  )
}
