import { afterEach, describe, expect, it } from "vitest"
import type { Server } from "node:http"
import { startWorkerHealthServer } from "@/server/jobs/worker-health"

let server: Server | undefined

afterEach(async () => {
  if (!server) return
  await new Promise<void>((resolve, reject) => {
    server?.close((error) => (error ? reject(error) : resolve()))
  })
  server = undefined
})

describe("worker health server", () => {
  it("returns 200 on /api/health and 404 elsewhere", async () => {
    server = await startWorkerHealthServer(0)
    const address = server.address()
    if (!address || typeof address === "string") {
      throw new Error("Health server did not bind a port")
    }
    const health = await fetch(`http://127.0.0.1:${address.port}/api/health`)
    expect(health.status).toBe(200)
    expect(await health.json()).toEqual({ ok: true, role: "worker" })
    const missing = await fetch(`http://127.0.0.1:${address.port}/`)
    expect(missing.status).toBe(404)
  })
})
