import { config } from "dotenv"
import { validatePassword } from "../server/auth/password-policy"
import { createPortalUser, getAccountByEmail } from "../server/services/accounts"
import { closeDb } from "../server/db/client"

config({ path: ".env.local" })
config()

const run = async () => {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD
  const name = process.env.BOOTSTRAP_ADMIN_NAME ?? "System Administrator"
  if (!email || !password) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD are required")
  }
  const policy = validatePassword(password, email)
  if (!policy.ok) {
    throw new Error(policy.message)
  }
  const existing = await getAccountByEmail(email)
  if (existing) {
    console.log("System administrator already exists")
    return
  }
  await createPortalUser({
    email,
    password,
    fullName: name,
    role: "system_admin",
    status: "active",
    emailVerified: true,
  })
  console.log("System administrator created")
}

run()
  .then(async () => {
    await closeDb()
  })
  .catch(async (error: unknown) => {
    console.error(error)
    await closeDb()
    process.exit(1)
  })
