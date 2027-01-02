import { config } from "dotenv"
import { seedRolePermissions } from "../server/services/accounts"
import { seedSettings } from "../server/services/settings"
import { getDb } from "../server/db/client"
import { categories } from "../server/db/schema"
import { closeDb } from "../server/db/client"

config({ path: ".env.local" })
config()

const OPPORTUNITY_CATEGORIES = [
  { name: "Employment", slug: "employment" },
  { name: "Internship", slug: "internship" },
  { name: "Graduate programme", slug: "graduate-programme" },
  { name: "Trainee Placement", slug: "trainee-placement" },
  { name: "Service Placement", slug: "service-placement" },
  { name: "Scholarship", slug: "scholarship" },
]

const run = async () => {
  await seedSettings()
  await seedRolePermissions()
  const db = getDb()
  for (const category of OPPORTUNITY_CATEGORIES) {
    await db
      .insert(categories)
      .values({ kind: "opportunity", name: category.name, slug: category.slug })
      .onConflictDoNothing()
  }
  console.log("Seed complete")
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
