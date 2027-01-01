import { hasConfidentialCopy } from "@/server/services/notifications"

const MAX_LENGTH = 500

export const decisionReason = (reason: unknown, required: boolean): string | null => {
  const text = typeof reason === "string" ? reason.trim() : ""
  if (required && !text) {
    throw new Error("A reason is required for this decision")
  }
  if (text.length > MAX_LENGTH) {
    throw new Error(`The reason cannot be longer than ${MAX_LENGTH} characters`)
  }
  return text || null
}

export const sendableReason = (reason: unknown, required: boolean): string | null => {
  const text = decisionReason(reason, required)
  if (text && hasConfidentialCopy(text)) {
    throw new Error("This reason is sent to the person, so it cannot mention passwords, security tokens or case notes")
  }
  return text
}
