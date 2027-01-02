import { config as loadEnv } from "dotenv"
import postgres from "postgres"
import { spawn } from "node:child_process"

loadEnv({ path: ".env.local" })
loadEnv()

const runSeed = () =>
  new Promise<void>((resolve, reject) => {
    const child = spawn("npx", ["tsx", "scripts/seed-browser-users.ts"], {
      stdio: "inherit",
      env: process.env,
    })
    child.on("exit", (code) => {
      if (code === 0) resolve()
      else reject(new Error(`seed-browser-users exited with ${code}`))
    })
  })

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
  await runSeed()
}
