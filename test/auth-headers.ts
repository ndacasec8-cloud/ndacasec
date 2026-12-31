import { auth } from "@/server/auth/auth"

const cookieHeaderFrom = (response: Response): string => {
  const cookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie") ?? ""]
  return cookies
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ")
}

export const signInHeaders = async (email: string, password: string): Promise<Headers> => {
  const response = await auth.api.signInEmail({
    body: { email, password },
    asResponse: true,
  })
  if (!response.ok) {
    throw new Error(`Sign-in failed for ${email}: ${response.status}`)
  }
  const headers = new Headers()
  headers.set("cookie", cookieHeaderFrom(response))
  headers.set("origin", process.env.APP_URL ?? "http://localhost:3000")
  return headers
}

export const anonymousHeaders = (): Headers => {
  const headers = new Headers()
  headers.set("origin", process.env.APP_URL ?? "http://localhost:3000")
  return headers
}
