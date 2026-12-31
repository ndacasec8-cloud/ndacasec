import { config } from "dotenv"
import { runWorkerLoop } from "../server/jobs/worker"

config({ path: ".env.local" })
config()

runWorkerLoop().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
