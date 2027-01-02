import { FileText } from "lucide-react"
import { listPublicResources } from "@/server/services/content"
import { PublicShell } from "@/ui/public-shell"

export default async function ResourcesPage() {
  let rows: Awaited<ReturnType<typeof listPublicResources>> = []
  try {
    rows = await listPublicResources()
  } catch {
    return (
      <PublicShell banner={{ title: "Resources", crumb: "Resources" }}>
        <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)]">
          Resources are not available.
        </p>
      </PublicShell>
    )
  }
  return (
    <PublicShell banner={{ title: "Resources", crumb: "Resources" }}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Guides, templates, and links that support CV writing, interviews, and career planning.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
            No resources are published yet.
          </p>
        ) : (
          rows.map((row) => (
            <article key={row.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <FileText size={22} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold">{row.title}</h2>
              <p className="mt-2 text-[var(--color-muted-foreground)]">{row.description}</p>
              <div className="mt-4 flex flex-wrap gap-4">
                {row.documentId ? (
                  <a className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={`/api/resources/${row.id}/file`}>
                    Download file
                  </a>
                ) : null}
                {row.externalUrl ? (
                  <a className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={row.externalUrl}>
                    Open resource
                  </a>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>
    </PublicShell>
  )
}
