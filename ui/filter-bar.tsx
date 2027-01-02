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
  <form method="get" action={path} role="search" className="mb-5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    <div className="mt-4 flex flex-wrap gap-2">
      <Button type="submit" className="gap-2 text-sm">
        <Search size={16} aria-hidden="true" />
        Apply
      </Button>
      {filtered ? (
        <Button href={path} variant="secondary" className="text-sm">
          Reset
        </Button>
      ) : null}
    </div>
  </form>
)
