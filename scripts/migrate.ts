import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { config } from "dotenv"
import postgres from "postgres"

config({ path: ".env.local" })
config()

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run migrations")
}

const sql = postgres(databaseUrl, { max: 1 })

const run = async () => {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `
  const directory = path.join(process.cwd(), "db/migrations")
  const files = (await readdir(directory))
    .filter((file) => file.endsWith(".sql"))
    .sort()

  for (const file of files) {
    const applied = await sql`SELECT id FROM schema_migrations WHERE id = ${file}`
    if (applied.length > 0) {
      continue
    }
    const body = await readFile(path.join(directory, file), "utf8")
    await sql.begin(async (tx) => {
      await tx.unsafe(body)
      await tx`INSERT INTO schema_migrations (id) VALUES (${file}) ON CONFLICT (id) DO NOTHING`
    })
    console.log(`Applied ${file}`)
  }
}

run()
  .then(async () => {
    await sql.end({ timeout: 5 })
  })
  .catch(async (error: unknown) => {
    console.error(error)
    await sql.end({ timeout: 5 })
    process.exit(1)
  })
