import { KeyRound } from "lucide-react"
import { AuthShell } from "@/ui/auth-shell"
import { ForgotPasswordForm } from "@/ui/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset Password"
      subtitle="Enter your email and we'll send you a link to reset your password."
      icon={<KeyRound className="h-8 w-8" aria-hidden="true" />}
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
