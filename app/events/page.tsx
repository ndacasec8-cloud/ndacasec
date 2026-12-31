import { PublicShell } from "@/ui/public-shell"

export default function EventsPage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Events
      </h1>
      <p className="mt-4 max-w-3xl text-lg">
        Career events will be listed here. This release lists events without registration.
      </p>
    </PublicShell>
  )
}
