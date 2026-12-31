import { Suspense } from "react"
import { PublicShell } from "@/ui/public-shell"
import { InviteForm } from "@/ui/invite-form"

export default function InvitePage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Accept staff invitation
      </h1>
      <Suspense fallback={<p className="mt-4">Loading invitation…</p>}>
        <InviteForm />
      </Suspense>
    </PublicShell>
  )
}
