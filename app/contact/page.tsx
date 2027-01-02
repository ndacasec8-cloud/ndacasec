import { getLivePages } from "@/server/config/school"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { EnquiryForm } from "@/ui/enquiry-form"
import { PublicShell } from "@/ui/public-shell"

export default async function ContactPage() {
  const school = await getLiveSchoolConfig()
  const pages = await getLivePages()

  return (
    <PublicShell banner={pages.banners.contact}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        {pages.contactIntro.includes("working days") ? pages.contactIntro : "We reply by email within 3 working days."}
      </p>
      <dl className="mt-8 space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
        <div>
          <dt className="font-semibold">Email</dt>
          <dd>{school.supportEmail}</dd>
        </div>
        {school.contactPhone ? (
          <div>
            <dt className="font-semibold">Phone</dt>
            <dd>{school.contactPhone}</dd>
          </div>
        ) : null}
        {school.address ? (
          <div>
            <dt className="font-semibold">Address</dt>
            <dd>{school.address}</dd>
          </div>
        ) : null}
      </dl>
      <EnquiryForm />
    </PublicShell>
  )
}
