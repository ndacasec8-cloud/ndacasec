import { afterEach, describe, expect, it } from "vitest"
import { getAuthSecret, getR2Config, getTrustedOrigins, railwayCanonicalRedirect, validateRuntimeEnv } from "@/server/config/env"

const original = { ...process.env }

afterEach(() => {
  process.env = { ...original }
})

describe("environment validation", () => {
  it("derives the R2 endpoint from the account id when R2_ENDPOINT is absent", () => {
    process.env.R2_ACCOUNT_ID = "acct123"
    process.env.R2_ACCESS_KEY_ID = "key"
    process.env.R2_SECRET_ACCESS_KEY = "secret"
    process.env.R2_BUCKET = "bucket"
    delete process.env.R2_ENDPOINT
    expect(getR2Config().endpoint).toBe("https://acct123.r2.cloudflarestorage.com")
  })

  it("uses R2_ENDPOINT when it is set", () => {
    process.env.R2_ACCOUNT_ID = "acct123"
    process.env.R2_ACCESS_KEY_ID = "key"
    process.env.R2_SECRET_ACCESS_KEY = "secret"
    process.env.R2_BUCKET = "bucket"
    process.env.R2_ENDPOINT = "https://example.r2.cloudflarestorage.com"
    expect(getR2Config().endpoint).toBe("https://example.r2.cloudflarestorage.com")
  })

  it("fails clearly when a required production variable is missing", () => {
    process.env.APP_URL = "https://example.test"
    process.env.DATABASE_URL = "postgresql://example"
    process.env.BETTER_AUTH_SECRET = "test-better-auth-secret-value-32ch"
    process.env.OBJECT_STORE = "r2"
    process.env.EMAIL_TRANSPORT = "memory"
    process.env.R2_ACCOUNT_ID = "acct123"
    process.env.R2_ACCESS_KEY_ID = "key"
    process.env.R2_SECRET_ACCESS_KEY = "secret"
    delete process.env.R2_BUCKET
    expect(() => validateRuntimeEnv()).toThrow("Missing required environment variable R2_BUCKET")
  })

  it("appends comma-separated trusted origins to the app origin", () => {
    process.env.APP_URL = "https://nda.example"
    process.env.TRUSTED_ORIGINS = " https://www.nda.example/ , https://nda.example "
    expect(getTrustedOrigins()).toEqual(["https://nda.example", "https://www.nda.example"])
  })

  it("redirects a Railway host to the canonical app URL and leaves health checks alone", () => {
    process.env.APP_URL = "https://nda.example"
    expect(railwayCanonicalRedirect("web-production.up.railway.app", "/login", "?next=%2Fadmin")).toBe(
      "https://nda.example/login?next=%2Fadmin",
    )
    expect(railwayCanonicalRedirect("web-production.up.railway.app", "/api/health", "")).toBeNull()
    expect(railwayCanonicalRedirect("nda.example", "/login", "")).toBeNull()
    process.env.APP_URL = "https://web-production.up.railway.app"
    expect(railwayCanonicalRedirect("web-production.up.railway.app", "/login", "")).toBeNull()
  })

  it("allows a missing auth secret only during the production build", () => {
    delete process.env.BETTER_AUTH_SECRET
    process.env.NEXT_PHASE = "phase-production-build"
    expect(getAuthSecret()).toHaveLength(38)
    delete process.env.NEXT_PHASE
    expect(() => getAuthSecret()).toThrow("Missing required environment variable BETTER_AUTH_SECRET")
  })
})
