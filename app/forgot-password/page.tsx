import { PublicShell } from "@/ui/public-shell"
import { ForgotPasswordForm } from "@/ui/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Reset your password
      </h1>
      <p className="mt-4 max-w-xl text-lg">
        Enter your email. If an account exists, we will send a time-limited reset link.
      </p>
      <ForgotPasswordForm />
    </PublicShell>
  )
}
