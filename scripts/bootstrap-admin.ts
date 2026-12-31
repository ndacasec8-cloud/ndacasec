import { config } from "dotenv"
import { validateRuntimeEnv } from "../server/config/env"
import { bootstrapSystemAdmin } from "../server/services/bootstrap"
import { closeDb } from "../server/db/client"

config({ path: ".env.local" })
config()

const run = async () => {
  validateRuntimeEnv()
  const result = await bootstrapSystemAdmin({
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    fullName: process.env.BOOTSTRAP_ADMIN_NAME,
  })
  if (result.created) {
    console.log("System administrator created and setup email queued")
    return
  }
  console.log("System administrator already exists")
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
