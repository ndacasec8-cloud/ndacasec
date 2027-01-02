import { Button } from "@/ui/button"
import { PageSizeSelect } from "@/ui/page-size-select"

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const

export const Pagination = ({
  page,
  pageSize,
  total,
  noun,
  hrefFor,
  path,
  params,
}: {
  page: number
  pageSize: number
  total: number
  noun: { one: string; many: string }
  hrefFor: (page: number) => string
  path?: string
  params?: Record<string, string | number | undefined>
}) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav className="mt-4 flex flex-wrap items-end justify-between gap-3" aria-label="Pages">
      <p className="type-help">
        {total.toLocaleString("en-GB")} {total === 1 ? noun.one : noun.many}
        {pageCount > 1 ? `, page ${page} of ${pageCount}` : ""}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        {path && params ? (
          <form method="get" action={path} className="flex items-end gap-2">
            {Object.entries(params).map(([key, value]) =>
              key === "pageSize" || key === "page" || value === undefined || value === "" ? null : (
                <input key={key} type="hidden" name={key} value={String(value)} />
              ),
            )}
            <input type="hidden" name="page" value="1" />
            <PageSizeSelect pageSize={pageSize} />
          </form>
        ) : null}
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
      </div>
    </nav>
  )
}
