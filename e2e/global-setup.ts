import { config as loadEnv } from "dotenv"
import postgres from "postgres"

loadEnv({ path: ".env.local" })
loadEnv()

export default async function globalSetup() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for local e2e setup")
  }
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    await sql`truncate table rate_limits`
  } finally {
    await sql.end({ timeout: 5 })
  }
}
