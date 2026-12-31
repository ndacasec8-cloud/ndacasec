import { listPublicResources } from "@/server/services/content"
import { PublicShell } from "@/ui/public-shell"

export default async function ResourcesPage() {
  let rows: Awaited<ReturnType<typeof listPublicResources>> = []
  try {
    rows = await listPublicResources()
  } catch {
    return (
      <PublicShell>
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Resources</h1>
        <p className="mt-4">Resources are not available.</p>
      </PublicShell>
    )
  }
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Resources</h1>
      <ul className="mt-6 space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p className="font-semibold">{row.title}</p>
            <p className="mt-2">{row.description}</p>
            {row.externalUrl ? (
              <a className="underline" href={row.externalUrl}>
                Open resource
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </PublicShell>
  )
}
