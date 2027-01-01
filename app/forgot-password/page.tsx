import { KeyRound } from "lucide-react"
import { AuthShell } from "@/ui/auth-shell"
import { ForgotPasswordForm } from "@/ui/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your email. If an account exists, we will send a time-limited reset link."
      icon={<KeyRound className="h-8 w-8" aria-hidden="true" />}
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
