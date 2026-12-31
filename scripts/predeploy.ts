import { spawnSync } from "node:child_process"

const run = (command: string, args: string[]) => {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

run("npx", ["tsx", "scripts/migrate.ts"])
run("npx", ["tsx", "scripts/seed.ts"])
run("npx", ["tsx", "scripts/bootstrap-admin.ts"])
