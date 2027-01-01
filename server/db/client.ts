import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import { getDatabaseUrl } from "@/server/config/env"
import { schema } from "@/server/db/schema"

type SqlClient = ReturnType<typeof postgres>
type Database = ReturnType<typeof drizzle<typeof schema>>

export type DbExecutor = Pick<Database, "select" | "insert" | "update" | "delete">

const globalStore = globalThis as typeof globalThis & {
  casecSql?: SqlClient
  casecDb?: Database
}

export const getSql = (): SqlClient => {
  if (!globalStore.casecSql) {
    globalStore.casecSql = postgres(getDatabaseUrl(), { max: 10 })
  }
  return globalStore.casecSql
}

export const getDb = (): Database => {
  if (!globalStore.casecDb) {
    globalStore.casecDb = drizzle(getSql(), { schema })
  }
  return globalStore.casecDb
}

export const closeDb = async (): Promise<void> => {
  if (globalStore.casecSql) {
    await globalStore.casecSql.end({ timeout: 5 })
    globalStore.casecSql = undefined
    globalStore.casecDb = undefined
  }
}
