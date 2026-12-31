import { createServer, type Server } from "node:http"

export const startWorkerHealthServer = (port: number): Promise<Server> =>
  new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      if (request.method === "GET" && request.url?.split("?")[0] === "/api/health") {
        response.writeHead(200, { "content-type": "application/json" })
        response.end(JSON.stringify({ ok: true, role: "worker" }))
        return
      }
      response.writeHead(404, { "content-type": "application/json" })
      response.end(JSON.stringify({ ok: false }))
    })
    server.once("error", reject)
    server.listen(port, "0.0.0.0", () => resolve(server))
  })
