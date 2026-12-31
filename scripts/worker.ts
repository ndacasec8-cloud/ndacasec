import { config } from "dotenv"
import { validateRuntimeEnv } from "../server/config/env"
import { runWorkerLoop } from "../server/jobs/worker"

config({ path: ".env.local" })
config()

validateRuntimeEnv()

runWorkerLoop().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
