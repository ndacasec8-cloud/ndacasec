const COMMON_PASSWORDS = new Set(
  [
    "password",
    "password123",
    "password123!",
    "1234567890",
    "qwertyuiop",
    "letmein123",
    "welcome123",
    "admin12345",
    "iloveyou1!",
    "changeme1!",
    "passw0rd!",
    "Password1!",
    "Password12!",
    "Qwerty123!",
    "Welcome1!",
    "Admin1234!",
  ].map((value) => value.toLowerCase()),
)

export type PasswordPolicyResult =
  | { ok: true }
  | { ok: false; message: string }

export const validatePassword = (password: string, email?: string): PasswordPolicyResult => {
  if (password.length < 10) {
    return { ok: false, message: "Password must be at least 10 characters." }
  }
  if (password.length > 128) {
    return { ok: false, message: "Password must be at most 128 characters." }
  }
  if (!/[a-z]/.test(password)) {
    return { ok: false, message: "Password must include a lowercase letter." }
  }
  if (!/[A-Z]/.test(password)) {
    return { ok: false, message: "Password must include an uppercase letter." }
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, message: "Password must include a digit." }
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { ok: false, message: "Password must include a symbol." }
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return { ok: false, message: "Password is too common. Choose a different password." }
  }
  if (email) {
    const local = email.split("@")[0]?.toLowerCase()
    if (local && local.length >= 3 && password.toLowerCase().includes(local)) {
      return { ok: false, message: "Password must not contain your email name." }
    }
  }
  return { ok: true }
}
