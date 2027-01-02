import { readdir } from "node:fs/promises"
import path from "node:path"
import type { Role } from "@/server/auth/roles"

export type RouteAccess = "public" | "session" | Role[]

export type RouteInventoryEntry = {
  file: string
  path: string
  methods: string[]
  access: RouteAccess
}

const FAKE_ID = "00000000-0000-4000-8000-000000000001"

const ACCESS: Record<string, RouteAccess> = {
  "api/health": "public",
  "api/auth/[...all]": "public",
  "api/register": "public",
  "api/otp/verify": "public",
  "api/otp/resend": "public",
  "api/opportunities": "public",
  "api/opportunities/[id]": "public",
  "api/events": "public",
  "api/event-images/[id]/[size]": "public",
  "api/opportunity-images/[id]/[size]": "public",
  "api/admin/events/[id]/images": ["casec_admin", "system_admin"],
  "api/opportunities/[id]/image": ["employer", "casec_admin", "system_admin"],
  "api/resources": "public",
  "api/resources/[id]/file": "public",
  "api/enquiries": "public",
  "api/enquiries/[id]": "session",
  "api/content": "public",
  "api/newsletter": "public",
  "api/newsletter/confirm": "public",
  "api/newsletter/unsubscribe": "public",
  "api/set-password": "public",
  "api/invitations/accept": "public",
  "api/files/memory-download": "public",
  "api/files/memory-upload": "public",
  "api/account": "session",
  "api/account/me": "session",
  "api/account/gated": "session",
  "api/notifications": "session",
  "api/dashboard": "session",
  "api/privacy": "session",
  "api/overlay": "session",
  "api/overlay/assets": ["system_admin"],
  "api/brand/[id]": "public",
  "api/files/sign-upload": "session",
  "api/files/complete": "session",
  "api/files/[id]/download": "session",
  "api/files/[id]/content": "session",
  "api/avatars": "session",
  "api/avatars/[accountId]/[size]": "session",
  "api/admin/avatars/[accountId]": ["casec_admin", "system_admin"],
  "api/profile": ["student", "alumni"],
  "api/profile/[accountId]": ["student", "alumni", "casec_admin", "system_admin"],
  "api/profile/documents": ["student", "alumni"],
  "api/applications": ["student", "alumni"],
  "api/applications/[id]": "session",
  "api/applications/[id]/events": "session",
  "api/saved-jobs": ["student", "alumni"],
  "api/recommendations": ["student", "alumni"],
  "api/counselling/slots": ["student", "alumni", "counsellor", "casec_admin", "system_admin"],
  "api/counselling/bookings": ["student", "alumni", "counsellor", "casec_admin", "system_admin"],
  "api/counselling/bookings/[id]": "session",
  "api/cvs": ["student", "alumni"],
  "api/cvs/[id]": ["student", "alumni"],
  "api/clinic": ["student", "alumni", "counsellor", "casec_admin", "system_admin"],
  "api/clinic/[id]": "session",
  "api/siwes": ["student", "employer", "casec_admin", "system_admin"],
  "api/siwes/[id]": "session",
  "api/directory": ["student", "alumni", "casec_admin", "system_admin"],
  "api/directory/[id]": ["student", "alumni", "casec_admin", "system_admin"],
  "api/directory/[id]/photo": ["student", "alumni", "casec_admin", "system_admin"],
  "api/connections": ["student", "alumni", "casec_admin", "system_admin"],
  "api/connections/[id]": ["student", "alumni"],
  "api/mentoring": ["student", "alumni"],
  "api/mentorship": "session",
  "api/outcomes": ["alumni", "casec_admin", "system_admin"],
  "api/readiness": ["student", "casec_admin", "system_admin"],
  "api/seasons": "session",
  "api/seasons/[id]": "session",
  "api/interviews": ["student", "alumni"],
  "api/interviews/[id]": ["employer", "casec_admin", "system_admin"],
  "api/employer/organisation": ["employer"],
  "api/employer/opportunities/[id]/applications": ["employer"],
  "api/employer/applications": ["employer"],
  "api/verification/evidence": ["student", "alumni"],
  "api/case-notes": ["counsellor", "casec_admin", "system_admin"],
  "api/follow-ups": ["counsellor", "casec_admin", "system_admin"],
  "api/at-risk": ["counsellor", "casec_admin", "system_admin"],
  "api/reports": ["casec_admin", "system_admin"],
  "api/admin": ["casec_admin", "system_admin"],
  "api/admin/users": ["casec_admin", "system_admin"],
  "api/admin/users/[id]/status": ["casec_admin", "system_admin"],
  "api/admin/profiles": ["casec_admin", "system_admin"],
  "api/admin/mentoring": ["casec_admin", "system_admin"],
  "api/admin/employers": ["casec_admin", "system_admin"],
  "api/admin/employers/[id]": ["casec_admin", "system_admin"],
  "api/admin/opportunities": ["casec_admin", "system_admin"],
  "api/admin/opportunities/[id]": ["casec_admin", "system_admin"],
  "api/admin/opportunities/[id]/exceptions": ["casec_admin", "system_admin"],
  "api/admin/applications": ["casec_admin", "system_admin"],
  "api/admin/applications/[id]": ["casec_admin", "system_admin"],
  "api/admin/verification": ["casec_admin", "system_admin"],
  "api/admin/verification/[id]": ["casec_admin", "system_admin"],
  "api/admin/verification/import": ["casec_admin", "system_admin"],
  "api/admin/invitations": ["casec_admin", "system_admin"],
  "api/admin/invitations/[id]": ["casec_admin", "system_admin"],
  "api/admin/categories": ["casec_admin", "system_admin"],
  "api/admin/newsletter": ["casec_admin", "system_admin"],
  "api/admin/stories": ["casec_admin", "system_admin"],
  "api/admin/launch-content": ["casec_admin", "system_admin"],
  "api/admin/enquiries": ["casec_admin", "system_admin"],
  "api/admin/notifications": ["casec_admin", "system_admin"],
  "api/admin/migration": ["casec_admin", "system_admin"],
  "api/admin/alumni/convert": ["casec_admin", "system_admin"],
  "api/admin/audit": ["casec_admin", "system_admin"],
  "api/admin/monitoring": ["casec_admin", "system_admin"],
  "api/admin/backups": ["system_admin"],
  "api/admin/backups/[id]/content": ["system_admin"],
  "api/admin/settings": ["system_admin"],
  "api/admin/roles": ["system_admin"],
}

const walk = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else if (entry.name === "route.ts") files.push(full)
  }
  return files
}

export const listRouteFiles = async () => {
  const root = path.join(process.cwd(), "app")
  const files = await walk(path.join(root, "api"))
  return files.map((file) => path.relative(root, file).replace(/\\/g, "/").replace(/\/route\.ts$/, ""))
}

export const buildRouteInventory = async (): Promise<RouteInventoryEntry[]> => {
  const files = await listRouteFiles()
  return files.map((file) => {
    const access = ACCESS[file]
    if (!access) {
      throw new Error(`Route inventory is missing ${file}`)
    }
    return {
      file,
      path: `/${file
        .replace("[id]", FAKE_ID)
        .replace("[accountId]", FAKE_ID)
        .replace("[size]", "480")
        .replace("[...all]", "session")}`,
      methods: ["GET"],
      access,
    }
  })
}

export const ACCESS_MAP = ACCESS
export const FAKE_ROUTE_ID = FAKE_ID
