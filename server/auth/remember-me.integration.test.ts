import { beforeEach, describe, expect, it } from "vitest"
import { auth } from "@/server/auth/auth"
import { createPortalUser } from "@/server/services/accounts"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const sessionCookie = (response: Response) => {
  const cookies = response.headers.getSetCookie()
  return cookies.find((cookie) => cookie.includes("better-auth.session_token=")) ?? ""
}

describe("remember me session persistence", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("keeps a persistent session cookie when remember me is on", async () => {
    await createPortalUser({
      email: "remember@example.edu",
      password: PASSWORD,
      fullName: "Remember",
      role: "student",
    })
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "remember@example.edu",
          password: PASSWORD,
          rememberMe: true,
        }),
      }),
    )
    expect(response.ok).toBe(true)
    const cookie = sessionCookie(response)
    expect(cookie).toMatch(/Max-Age=/i)
  })

  it("uses a browser-session cookie when remember me is off", async () => {
    await createPortalUser({
      email: "session-only@example.edu",
      password: PASSWORD,
      fullName: "Session Only",
      role: "student",
    })
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          email: "session-only@example.edu",
          password: PASSWORD,
          rememberMe: false,
        }),
      }),
    )
    expect(response.ok).toBe(true)
    const cookie = sessionCookie(response)
    expect(cookie).toContain("better-auth.session_token=")
    expect(cookie).not.toMatch(/Max-Age=/i)
    expect(cookie).not.toMatch(/Expires=/i)
  })
})
