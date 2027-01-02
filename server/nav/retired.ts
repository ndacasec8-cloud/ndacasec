/** Paths and labels retired from the product; strip from published overlays without rewriting storage. */
const RETIRED_HREFS = new Set(["/run-las", "/run-las/apply", "/cv-builder"])
const RETIRED_LABELS = new Set(["run-las", "run las"])

export const isRetiredNavItem = (item: { href?: string; label?: string }): boolean => {
  const href = (item.href ?? "").trim().toLowerCase().replace(/\/+$/, "") || "/"
  if (RETIRED_HREFS.has(href)) return true
  const label = (item.label ?? "").trim().toLowerCase()
  return RETIRED_LABELS.has(label)
}

export const withoutRetiredNav = <T extends { href?: string; label?: string }>(items: T[]): T[] =>
  items.filter((item) => !isRetiredNavItem(item))
