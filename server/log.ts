
const SECRET_KEYS = [
  "password",
  "token",
  "secret",
  "authorization",
  "cookie",
  "session",
  "reset",
  "accesskey",
  "apikey",
]

const redactValue = (key: string, value: unknown): unknown => {
  const lowered = key.toLowerCase()
  if (SECRET_KEYS.some((part) => lowered.includes(part))) {
    return "[redacted]"
  }
  if (typeof value === "string" && value.length > 500) {
    return `${value.slice(0, 80)}…[truncated]`
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return redactRecord(value as Record<string, unknown>)
  }
  return value
}

export const redactRecord = (input: Record<string, unknown>): Record<string, unknown> => {
  const output: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input)) {
    output[key] = redactValue(key, value)
  }
  return output
}

type LogFields = Record<string, unknown>

const write = (level: string, message: string, fields: LogFields = {}) => {
  const line = {
    level,
    message,
    time: new Date().toISOString(),
    ...redactRecord(fields),
  }
  const encoded = JSON.stringify(line)
  if (level === "error") {
    console.error(encoded)
    return
  }
  console.log(encoded)
}

export const log = {
  info: (message: string, fields?: LogFields) => write("info", message, fields),
  warn: (message: string, fields?: LogFields) => write("warn", message, fields),
  error: (message: string, fields?: LogFields) => write("error", message, fields),
}
