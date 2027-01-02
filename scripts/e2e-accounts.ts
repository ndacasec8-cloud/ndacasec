import { config } from "dotenv"
import { cleanupE2eAccounts, createE2eAccounts } from "../server/e2e/accounts"
import type { Role } from "../server/auth/roles"
import { closeDb } from "../server/db/client"

config({ path: ".env.local" })
config()

const run = async () => {
  const command = process.argv[2]
  const confirmed = process.argv.includes("--confirm-live")
  if (!confirmed) {
    throw new Error("Refusing to run without --confirm-live")
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required")
  }
  if (command === "create") {
    const runId = process.env.E2E_RUN_ID ?? Date.now().toString(36)
    const full = process.argv.includes("--full")
    const roles: Role[] | undefined = full ? undefined : ["student", "employer"]
    const accounts = await createE2eAccounts(runId, roles)
    console.log(JSON.stringify({ runId, accounts }, null, 2))
    return
  }
  if (command === "cleanup") {
    const result = await cleanupE2eAccounts()
    console.log(JSON.stringify(result))
    return
  }
  throw new Error("Use create or cleanup")
}

run()
  .then(async () => {
    await closeDb()
  })
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    await closeDb()
    process.exit(1)
  })
