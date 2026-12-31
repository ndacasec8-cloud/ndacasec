import { spawn } from "node:child_process"
import { config } from "dotenv"
import { resolveServiceRole } from "../server/runtime/service-role"

config({ path: ".env.local" })
config()

const role = resolveServiceRole(process.env.SERVICE_ROLE)

if (role === "worker") {
  const { validateRuntimeEnv } = await import("../server/config/env")
  const { startWorkerHealthServer } = await import("../server/jobs/worker-health")
  const { runWorkerLoop } = await import("../server/jobs/worker")
  validateRuntimeEnv()
  const port = Number(process.env.PORT ?? "3000")
  await startWorkerHealthServer(port)
  await runWorkerLoop()
} else {
  const port = process.env.PORT ?? "3000"
  const child = spawn("npx", ["next", "start", "-H", "0.0.0.0", "-p", port], {
    stdio: "inherit",
    env: process.env,
  })
  child.on("exit", (code) => {
    process.exit(code ?? 1)
  })
}
