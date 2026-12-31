import { Button } from "@/ui/button"

export const Pagination = ({
  page,
  pageCount,
  onPageChange,
}: {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}) => (
  <nav className="mt-4 flex items-center gap-3" aria-label="Pagination">
    <Button
      type="button"
      variant="secondary"
      disabled={page <= 1}
      onClick={() => onPageChange(page - 1)}
    >
      Previous
    </Button>
    <p>
      Page {page} of {Math.max(pageCount, 1)}
    </p>
    <Button
      type="button"
      variant="secondary"
      disabled={page >= pageCount}
      onClick={() => onPageChange(page + 1)}
    >
      Next
    </Button>
  </nav>
)
