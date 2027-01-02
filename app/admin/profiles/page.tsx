import { redirect } from "next/navigation"
import { buildHref, type SearchParams } from "@/ui/query"

export default async function AdminProfilesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const query: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(params)) {
    query[key] = Array.isArray(value) ? value[0] : value
  }
  redirect(buildHref("/admin/students", query))
}
