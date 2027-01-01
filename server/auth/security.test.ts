import { describe, expect, it } from "vitest"
import { NextRequest } from "next/server"
import { proxy } from "@/proxy"
import { assertSameOrigin } from "@/server/http"
import { parseCsv } from "@/server/identity/csv"
import { GET as searchOpportunities } from "@/app/api/opportunities/route"

describe("P10 security checks", () => {
  it("sets security headers", () => {
    const response = proxy(new NextRequest("http://localhost:3000/"))
    expect(response.headers.get("X-Frame-Options")).toBe("DENY")
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff")
    expect(response.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'")
  })

  it("lets an HTTPS session cookie open a protected page", () => {
    const request = new NextRequest("https://portal.example/student", {
      headers: { cookie: "__Secure-better-auth.session_token=session-token" },
    })
    const response = proxy(request)
    expect(response.status).toBe(200)
    expect(response.headers.get("location")).toBeNull()
  })

  it("still redirects a protected page when no session cookie is present", () => {
    const response = proxy(new NextRequest("https://portal.example/student"))
    expect(response.status).toBe(307)
    expect(response.headers.get("location")).toContain("/login")
  })

  it("keeps the public alumni page open and still protects the alumni portal", () => {
    const publicPage = proxy(new NextRequest("https://portal.example/alumni-connect"))
    expect(publicPage.status).toBe(200)
    expect(publicPage.headers.get("location")).toBeNull()

    const portal = proxy(new NextRequest("https://portal.example/alumni"))
    expect(portal.status).toBe(307)
    expect(portal.headers.get("location")).toContain("/login")
  })

  it("rejects a cross-origin mutation", () => {
    const request = new Request("http://localhost:3000/api/account", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    })
    expect(() => assertSameOrigin(request)).toThrow("Forbidden")
  })

  it("treats CSV formula input as data", () => {
    const rows = parseCsv("email,full_name\n=cmd|'/c calc'!A0,Student")
    expect(rows[0]?.email).toBe("=cmd|'/c calc'!A0")
  })

  it("does not fail open on injection-like opportunity search", async () => {
    const response = await searchOpportunities(
      new Request("http://localhost:3000/api/opportunities?query=' OR 1=1 --"),
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as { rows: unknown[] }
    expect(Array.isArray(body.rows)).toBe(true)
  })
})
