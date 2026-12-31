import { getEmailTransportMode } from "@/server/config/env"
import { getMemoryTransport } from "@/server/email/memory"
import { createResendTransport } from "@/server/email/resend-transport"
import type { EmailTransport } from "@/server/email/transport"

let cached: EmailTransport | undefined

export const getEmailTransport = (): EmailTransport => {
  if (cached) {
    return cached
  }
  cached =
    getEmailTransportMode() === "memory" ? getMemoryTransport() : createResendTransport()
  return cached
}
