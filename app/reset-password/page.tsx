import { Suspense } from "react"
import { KeyRound } from "lucide-react"
import { AuthShell } from "@/ui/auth-shell"
import { ResetPasswordForm } from "@/ui/reset-password-form"

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use the link from your email to set a new password."
      icon={<KeyRound className="h-8 w-8" aria-hidden="true" />}
    >
      <Suspense fallback={<p>Loading reset form…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  )
}
