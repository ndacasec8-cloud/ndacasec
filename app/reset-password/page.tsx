import { Suspense } from "react"
import { ShieldCheck } from "lucide-react"
import { AuthShell } from "@/ui/auth-shell"
import { ResetPasswordForm } from "@/ui/reset-password-form"

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Create New Password"
      subtitle="Please enter a new secure password for your account."
      icon={<ShieldCheck className="h-8 w-8" aria-hidden="true" />}
    >
      <Suspense fallback={<p>Loading reset form…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  )
}
