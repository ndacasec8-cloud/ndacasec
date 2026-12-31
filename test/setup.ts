import { config } from "dotenv"

config({ path: ".env.local" })
config()

process.env.APP_URL ??= "http://localhost:3000"
process.env.BETTER_AUTH_SECRET ??= "test-better-auth-secret-value-32ch"
process.env.OBJECT_STORE ??= "memory"
process.env.EMAIL_TRANSPORT ??= "memory"
