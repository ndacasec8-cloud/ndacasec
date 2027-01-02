const isProductionBuild = () => process.env.NEXT_PHASE === "phase-production-build"

const required = (name: string): string => {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`)
  }
  return value
}

export const getAppUrl = (): string => process.env.APP_URL ?? "http://localhost:3000"

const originOf = (value: string): string | null => {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export const getTrustedOrigins = (): string[] => {
  const origins = [originOf(getAppUrl()) ?? getAppUrl().replace(/\/$/, "")]
  for (const part of (process.env.TRUSTED_ORIGINS ?? "").split(",")) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const origin = originOf(trimmed)
    if (origin && !origins.includes(origin)) origins.push(origin)
  }
  return origins
}

export const railwayCanonicalRedirect = (host: string, pathname: string, search: string): string | null => {
  const hostname = host.split(":")[0]?.trim().toLowerCase() ?? ""
  if (!hostname.endsWith(".up.railway.app")) return null
  if (pathname === "/api/health") return null
  const canonical = originOf(getAppUrl())
  if (!canonical) return null
  const canonicalHost = new URL(canonical).hostname.toLowerCase()
  if (canonicalHost === hostname || canonicalHost.endsWith(".up.railway.app")) return null
  const target = new URL(pathname + search, canonical)
  return target.toString()
}

export const getDatabaseUrl = (): string => {
  if (isProductionBuild() && !process.env.DATABASE_URL?.trim()) {
    return "postgresql://build:build@127.0.0.1:5432/build"
  }
  return required("DATABASE_URL")
}

export const getAuthSecret = (): string => {
  if (isProductionBuild() && !process.env.BETTER_AUTH_SECRET?.trim()) {
    return "build-time-placeholder-secret-value-32"
  }
  const secret = required("BETTER_AUTH_SECRET")
  if (secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters")
  }
  return secret
}

export const getObjectStoreMode = (): "r2" | "memory" => {
  const mode = process.env.OBJECT_STORE ?? "r2"
  if (mode !== "r2" && mode !== "memory") {
    throw new Error("OBJECT_STORE must be r2 or memory")
  }
  return mode
}

export const getEmailTransportMode = (): "resend" | "memory" => {
  const mode = process.env.EMAIL_TRANSPORT ?? "resend"
  if (mode !== "resend" && mode !== "memory") {
    throw new Error("EMAIL_TRANSPORT must be resend or memory")
  }
  return mode
}

export const getR2Config = () => {
  const accountId = required("R2_ACCOUNT_ID")
  const endpoint = process.env.R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`
  return {
    accountId,
    accessKeyId: required("R2_ACCESS_KEY_ID"),
    secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    bucket: required("R2_BUCKET"),
    endpoint,
  }
}

export const getResendConfig = () => ({
  apiKey: required("RESEND_API_KEY"),
  from: required("EMAIL_FROM"),
})

export const validateRuntimeEnv = (): void => {
  required("APP_URL")
  getDatabaseUrl()
  getAuthSecret()
  if (getObjectStoreMode() === "r2") {
    getR2Config()
  }
  if (getEmailTransportMode() === "resend") {
    getResendConfig()
  }
}
