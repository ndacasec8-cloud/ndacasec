import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { railwayCanonicalRedirect } from "@/server/config/env"

export const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
] as const

export const hasSessionCookie = (cookies: {
  get: (name: string) => { value: string } | undefined
}): boolean => SESSION_COOKIE_NAMES.some((name) => Boolean(cookies.get(name)?.value))

const PROTECTED_PREFIXES = [
  "/student",
  "/alumni",
  "/employer",
  "/counsellor",
  "/admin",
  "/system",
  "/account",
  "/applications",
  "/seasons",
  "/siwes",
  "/directory",
  "/connections",
  "/mentorship",
  "/my-mentorship",
]

const LEGACY_REDIRECTS: Record<string, string> = {
  "/run-las": "/",
  "/cv-builder": "/cv",
  "/jobs": "/opportunities",
}

export const proxy = (request: NextRequest) => {
  const host = request.headers.get("host") ?? request.nextUrl.host
  const canonical = railwayCanonicalRedirect(host, request.nextUrl.pathname, request.nextUrl.search)
  if (canonical) {
    return NextResponse.redirect(canonical, 308)
  }

  const pathname = request.nextUrl.pathname.replace(/\/+$/, "") || "/"
  const jobMatch = pathname.match(/^\/jobs\/([^/]+)$/)
  const legacyTarget =
    LEGACY_REDIRECTS[pathname] ??
    (pathname.startsWith("/run-las/") ? "/" : null) ??
    (jobMatch ? `/opportunities/${jobMatch[1]}` : null)
  if (legacyTarget) {
    const target = new URL(legacyTarget, request.url)
    target.search = request.nextUrl.search
    return NextResponse.redirect(target, 308)
  }

  if (pathname === "/alumni" && !hasSessionCookie(request.cookies)) {
    return NextResponse.redirect(new URL("/alumni-connect", request.url), 308)
  }

  const response = NextResponse.next()
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; frame-src https://www.youtube.com https://player.vimeo.com; frame-ancestors 'none'",
  )
  if (request.nextUrl.protocol === "https:") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains")
  }

  const needsSession = PROTECTED_PREFIXES.some(
    (prefix) =>
      request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`),
  )
  if (needsSession) {
    if (!hasSessionCookie(request.cookies)) {
      const login = new URL("/login", request.url)
      return NextResponse.redirect(login)
    }
  }
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon-192.png|icon-512.png|apple-touch-icon.png|manifest.webmanifest|brand/).*)"],
}
