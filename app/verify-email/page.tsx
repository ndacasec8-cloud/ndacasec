import { PublicShell } from "@/ui/public-shell"
import { ResendVerificationForm } from "@/ui/resend-verification-form"

export default function VerifyEmailPage() {
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Verify your email
      </h1>
      <p className="mt-4 max-w-xl text-lg">
        Open the verification link from your email, or request a new link below.
      </p>
      <ResendVerificationForm />
    </PublicShell>
  )
}
