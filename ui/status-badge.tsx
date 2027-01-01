const tones: Record<string, string> = {
  active: "bg-green-50 text-green-700 border-green-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  selected: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  pending_review: "bg-amber-50 text-amber-700 border-amber-200",
  submitted: "bg-amber-50 text-amber-700 border-amber-200",
  under_review: "bg-blue-50 text-blue-700 border-blue-200",
  shortlisted: "bg-blue-50 text-blue-700 border-blue-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
}

export const StatusBadge = ({ status }: { status: string }) => {
  const key = status.toLowerCase().replaceAll(" ", "_")
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${tones[key] ?? "border-gray-200 bg-gray-100 text-gray-600"}`}>
      {status.replaceAll("_", " ")}
    </span>
  )
}
