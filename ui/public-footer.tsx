import Link from "next/link"

type PublicFooterProps = {
  shortName: string
  centreName: string
  schoolName: string
  supportEmail: string
  contactPhone: string
  address: string
  aboutLabel: string
  contactLabel: string
  privacyLabel: string
  termsLabel: string
  faqLabel: string
  footerText: string
  newsletterText: string
}

export const PublicFooter = ({
  shortName,
  centreName,
  schoolName,
  supportEmail,
  contactPhone,
  address,
  aboutLabel,
  contactLabel,
  privacyLabel,
  termsLabel,
  faqLabel,
  footerText,
  newsletterText,
}: PublicFooterProps) => (
  <footer className="mt-auto border-t border-[color-mix(in_srgb,var(--color-footer-muted)_40%,transparent)] bg-[var(--color-footer)] py-12 text-[var(--color-footer-muted)]">
    <div className="mx-auto max-w-7xl px-4">
      <div className="mb-8 grid gap-8 md:grid-cols-4">
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-footer-muted)]">{shortName}</h2>
          <p className="text-sm leading-6 text-[var(--color-footer-muted)]">
            {footerText}
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-footer-muted)]">Quick Link</h2>
          <ul className="space-y-2 text-sm text-[var(--color-footer-muted)]">
            <li><Link href="/about" className="inline-flex min-h-11 items-center hover:underline">{aboutLabel}</Link></li>
            <li><Link href="/contact" className="inline-flex min-h-11 items-center hover:underline">{contactLabel}</Link></li>
            <li><Link href="/privacy" className="inline-flex min-h-11 items-center hover:underline">{privacyLabel}</Link></li>
            <li><Link href="/terms" className="inline-flex min-h-11 items-center hover:underline">{termsLabel}</Link></li>
            <li><Link href="/faq" className="inline-flex min-h-11 items-center hover:underline">{faqLabel}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-footer-muted)]">Contact</h2>
          <ul className="space-y-2 text-sm text-[var(--color-footer-muted)]">
            {address ? <li>{address}</li> : null}
            {contactPhone ? <li>{contactPhone}</li> : null}
            {supportEmail ? (
              <li>
                <a href={`mailto:${supportEmail}`} className="hover:underline">{supportEmail}</a>
              </li>
            ) : null}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-footer-muted)]">Newsletter</h2>
          <p className="mb-3 text-sm text-[var(--color-footer-muted)]">{newsletterText}</p>
          <form className="flex flex-col gap-2" action={`mailto:${supportEmail}`} method="get">
            <label className="sr-only" htmlFor="newsletter-email">Your email address</label>
            <input
              id="newsletter-email"
              type="email"
              name="email"
              placeholder="Your email address"
              className="min-h-11 rounded border border-[var(--color-footer-muted)] bg-[var(--color-footer)] px-3 py-2 text-sm text-[var(--color-footer-muted)]"
            />
            <button className="min-h-11 rounded bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-[var(--color-on-primary)] hover:bg-[var(--color-button-hover)]">
              Subscribe
            </button>
          </form>
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-[color-mix(in_srgb,var(--color-footer-muted)_40%,transparent)] pt-6 text-sm text-[var(--color-footer-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 {centreName}, {schoolName}. All Rights Reserved.</p>
        <p>Designed by {shortName} team</p>
      </div>
    </div>
  </footer>
)
