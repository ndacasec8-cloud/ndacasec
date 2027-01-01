import { config } from "dotenv"

config({ path: ".env.local", quiet: true })
config({ quiet: true })

const run = async () => {
  const email = process.argv[2]
  if (!email) {
    throw new Error("Usage: npm run e2e:otp -- delivered+e2e-...@resend.dev")
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required")
  }
  const { readE2eOtp } = await import("../server/services/otp-store")
  const { closeDb } = await import("../server/db/client")
  try {
    const code = await readE2eOtp(email)
    console.log(code)
  } finally {
    await closeDb()
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
