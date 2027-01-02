import { Button } from "@/ui/button"

export const Pagination = ({
  page,
  pageSize,
  total,
  noun,
  hrefFor,
}: {
  page: number
  pageSize: number
  total: number
  noun: { one: string; many: string }
  hrefFor: (page: number) => string
}) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Pages">
      <p className="text-sm text-gray-700">
        {total.toLocaleString("en-GB")} {total === 1 ? noun.one : noun.many}
        {pageCount > 1 ? `, page ${page} of ${pageCount}` : ""}
      </p>
      {pageCount > 1 ? (
        <div className="flex gap-2">
          {page > 1 ? (
            <Button href={hrefFor(page - 1)} variant="secondary">
              Previous
            </Button>
          ) : null}
          {page < pageCount ? (
            <Button href={hrefFor(page + 1)} variant="secondary">
              Next
            </Button>
          ) : null}
        </div>
      ) : null}
    </nav>
  )
}
