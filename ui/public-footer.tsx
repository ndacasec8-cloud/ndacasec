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
  <footer className="mt-auto border-t border-slate-800 bg-[var(--color-footer)] py-12 text-white">
    <div className="mx-auto max-w-7xl px-4">
      <div className="mb-8 grid gap-8 md:grid-cols-4">
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white">{shortName}</h2>
          <p className="text-sm leading-6 text-[var(--color-footer-muted)]">
            {footerText}
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white">Quick Link</h2>
          <ul className="space-y-2 text-sm text-[var(--color-footer-muted)]">
            <li><Link href="/about" className="inline-flex min-h-11 items-center hover:text-white">{aboutLabel}</Link></li>
            <li><Link href="/contact" className="inline-flex min-h-11 items-center hover:text-white">{contactLabel}</Link></li>
            <li><Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-white">{privacyLabel}</Link></li>
            <li><Link href="/terms" className="inline-flex min-h-11 items-center hover:text-white">{termsLabel}</Link></li>
            <li><Link href="/faq" className="inline-flex min-h-11 items-center hover:text-white">{faqLabel}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white">Contact</h2>
          <ul className="space-y-2 text-sm text-[var(--color-footer-muted)]">
            {address ? <li>{address}</li> : null}
            {contactPhone ? <li>{contactPhone}</li> : null}
            {supportEmail ? (
              <li>
                <a href={`mailto:${supportEmail}`} className="hover:text-white">{supportEmail}</a>
              </li>
            ) : null}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white">Newsletter</h2>
          <p className="mb-3 text-sm text-[var(--color-footer-muted)]">{newsletterText}</p>
          <form className="flex flex-col gap-2" action={`mailto:${supportEmail}`} method="get">
            <label className="sr-only" htmlFor="newsletter-email">Your email address</label>
            <input
              id="newsletter-email"
              type="email"
              name="email"
              placeholder="Your email address"
              className="min-h-11 rounded border border-stone-600 bg-stone-800 px-3 py-2 text-sm text-white"
            />
            <button className="min-h-11 rounded bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-dark)]">
              Subscribe
            </button>
          </form>
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-stone-700 pt-6 text-sm text-[var(--color-footer-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 {centreName}, {schoolName}. All Rights Reserved.</p>
        <p>Designed by {shortName} team</p>
      </div>
    </div>
  </footer>
)
