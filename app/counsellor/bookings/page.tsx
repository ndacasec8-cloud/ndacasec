import { requirePagePermission } from "@/server/auth/page-guards"
import {
  listBookableAccounts,
  listCounsellorsForBooking,
  listStaffBookings,
} from "@/server/services/counselling"
import { BookingActions, BookingRequestForm } from "@/ui/counselling-forms"
import { formatDateTime } from "@/ui/format"
import { academicSummary } from "@/ui/academic-summary"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

const PATH = "/counsellor/bookings"

const whenLabel = (booking: {
  startsAt: Date | null
  preferredDate: string | null
  preferredTime: string | null
}) => {
  if (booking.startsAt) return formatDateTime(booking.startsAt)
  if (booking.preferredDate || booking.preferredTime) {
    return `Preferred: ${[booking.preferredDate, booking.preferredTime].filter(Boolean).join(" · ")}`
  }
  return "—"
}

export default async function CounsellorBookingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("booking.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    graduationYear: textParam(params, "graduationYear"),
  }
  const [school, bookings, students, counsellors] = await Promise.all([
    getLiveSchoolConfig(),
    listStaffBookings(session.account, {
      query: filters.query,
      status: filters.status,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
    }),
    listBookableAccounts(session.account),
    listCounsellorsForBooking(session.account),
  ])
  return (
    <RoleShell
      title="Booking Requests"
      description="Review counselling requests, claim unassigned ones, and confirm the final time."
    >
      <BookingRequestForm
        mode="staff"
        students={students}
        counsellors={counsellors}
      />
      <h2 className="mt-2 text-2xl font-semibold">Request queue</h2>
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
          ...facultyDepartmentFields(school),
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          { key: "graduationYear", label: "Graduation year", type: "text", emptyLabel: "Any", placeholder: "YYYY" },
        ]}
      />
      <Table headers={["Person", "Purpose", "Status", "When", "Meeting", "Actions"]}>
        {bookings.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-6 text-center type-help">
              No bookings match these filters.
            </td>
          </tr>
        ) : (
          bookings.map((booking) => (
            <tr key={booking.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3">
                <p>{booking.requesterName ?? booking.guestEmail ?? "Guest"}</p>
                {booking.requesterAccountId ? <p className="type-help">{academicSummary(booking)}</p> : null}
              </td>
              <td className="px-3 py-3">
                <p>{booking.purpose}</p>
                {booking.details ? <p className="type-help">{booking.details}</p> : null}
                {booking.staffNote ? <p className="type-help">Note: {booking.staffNote}</p> : null}
              </td>
              <td className="px-3 py-3">{booking.status}</td>
              <td className="px-3 py-3">{whenLabel(booking)}</td>
              <td className="px-3 py-3 text-sm">{booking.meetingLink ?? "—"}</td>
              <td className="px-3 py-3">
                <BookingActions
                  bookingId={booking.id}
                  status={booking.status}
                  preferredDate={booking.preferredDate}
                  preferredTime={booking.preferredTime}
                  assigned={Boolean(booking.providerAccountId)}
                />
              </td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
