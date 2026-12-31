import { getContactContent, getSchoolConfig } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function ContactPage() {
  const school = getSchoolConfig()
  const contact = getContactContent()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {contact.title}
      </h1>
      <p className="mt-4 max-w-3xl text-lg">{contact.intro}</p>
      <dl className="mt-8 space-y-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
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
    </PublicShell>
  )
}
