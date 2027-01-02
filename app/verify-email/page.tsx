import { Mail } from "lucide-react"
import { AuthShell } from "@/ui/auth-shell"
import { OtpForm } from "@/ui/otp-form"

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>
}) {
  const params = await searchParams
  return (
    <AuthShell
      title="Enter verification code"
      subtitle="We sent a 6-digit code to your email. It expires in 10 minutes."
      icon={<Mail className="h-8 w-8" aria-hidden="true" />}
    >
      <OtpForm initialEmail={params.email ?? ""} />
    </AuthShell>
  )
}
