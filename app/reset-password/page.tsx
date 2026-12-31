import { Suspense } from "react"
import { PublicShell } from "@/ui/public-shell"
import { ResetPasswordForm } from "@/ui/reset-password-form"

export default function ResetPasswordPage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Choose a new password
      </h1>
      <Suspense fallback={<p className="mt-4">Loading reset form…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </PublicShell>
  )
}
