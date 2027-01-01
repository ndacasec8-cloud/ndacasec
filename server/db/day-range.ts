import { sql, type SQL } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"
import { schoolConfig } from "@/school/school.config"

const isDay = (value: string | undefined): value is string => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
}

export const withinDays = (column: PgColumn, from?: string, to?: string): SQL[] => {
  const filters: SQL[] = []
  if (isDay(from)) filters.push(sql`${column} >= (${from}::date)::timestamp at time zone ${schoolConfig.timeZone}`)
  if (isDay(to)) filters.push(sql`${column} < (${to}::date + 1)::timestamp at time zone ${schoolConfig.timeZone}`)
  return filters
}
