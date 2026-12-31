import Link from "next/link"

type PublicFooterProps = {
  centreName: string
  supportEmail: string
  privacyLabel: string
  termsLabel: string
}

export const PublicFooter = ({
  centreName,
  supportEmail,
  privacyLabel,
  termsLabel,
}: PublicFooterProps) => (
  <footer className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-card)]">
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm md:flex-row md:items-center md:justify-between">
      <p>
        {centreName}
        {supportEmail ? ` · ${supportEmail}` : ""}
      </p>
      <div className="flex gap-4">
        <Link href="/privacy" className="inline-flex min-h-11 items-center underline">
          {privacyLabel}
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center underline">
          {termsLabel}
        </Link>
      </div>
    </div>
  </footer>
)
