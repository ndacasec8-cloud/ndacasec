import { Suspense } from "react"
import { PublicShell } from "@/ui/public-shell"
import { SetPasswordForm } from "@/ui/set-password-form"

export default function SetPasswordPage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Set your password
      </h1>
      <p className="mt-4">Use the invitation link from your email to choose a password.</p>
      <Suspense>
        <SetPasswordForm />
      </Suspense>
    </PublicShell>
  )
}
