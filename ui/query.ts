export type SearchParams = Record<string, string | string[] | undefined>

export const textParam = (params: SearchParams, key: string): string | undefined => {
  const value = params[key]
  const first = (Array.isArray(value) ? value[0] : value)?.trim()
  return first ? first.slice(0, 200) : undefined
}

export const pageParam = (params: SearchParams): number => {
  const page = Number(textParam(params, "page") ?? "1")
  return Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1
}

export const pageSizeParam = (params: SearchParams, fallback = 20): number => {
  const size = Number(textParam(params, "pageSize") ?? String(fallback))
  return size === 10 || size === 20 || size === 50 ? size : fallback
}

export const buildHref = (path: string, params: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `${path}?${text}` : path
}

export const isUuid = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
