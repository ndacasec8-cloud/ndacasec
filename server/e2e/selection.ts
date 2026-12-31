export const E2E_EMAIL_PATTERN = /^delivered\+e2e-[a-z0-9_-]+@resend\.dev$/

export const isE2eEmail = (email: string): boolean =>
  E2E_EMAIL_PATTERN.test(email.trim().toLowerCase())

export const isE2ePreferences = (preferences: unknown): boolean =>
  Boolean(
    preferences &&
      typeof preferences === "object" &&
      "e2e" in preferences &&
      (preferences as { e2e?: unknown }).e2e === true,
  )

export const isE2eAccount = (row: { email: string; preferences?: unknown }): boolean =>
  isE2eEmail(row.email) && isE2ePreferences(row.preferences)

export const isE2eOrganisation = (row: {
  name: string
  officialEmail: string
}): boolean => row.name.startsWith("E2E ") && isE2eEmail(row.officialEmail)

export const e2eEmail = (role: string, runId: string): string =>
  `delivered+e2e-${role}-${runId}@resend.dev`
