import type { ReactNode } from "react"
import { Search } from "lucide-react"
import { Button } from "@/ui/button"

export const FilterBar = ({
  path,
  filtered,
  children,
}: {
  path: string
  filtered: boolean
  children: ReactNode
}) => (
  <form method="get" action={path} role="search" className="mb-5 rounded border border-gray-200 bg-white p-4">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    <div className="mt-4 flex flex-wrap gap-2">
      <Button type="submit" className="gap-2 text-sm">
        <Search size={18} aria-hidden="true" />
        Search
      </Button>
      {filtered ? (
        <Button href={path} variant="secondary" className="text-sm">
          Clear filters
        </Button>
      ) : null}
    </div>
  </form>
)
