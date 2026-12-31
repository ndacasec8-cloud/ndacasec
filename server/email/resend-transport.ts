import { Resend } from "resend"
import { getResendConfig } from "@/server/config/env"
import type { EmailTransport } from "@/server/email/transport"

export const createResendTransport = (): EmailTransport => {
  const config = getResendConfig()
  const client = new Resend(config.apiKey)
  return {
    send: async (message) => {
      const result = await client.emails.send({
        from: config.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      })
      if (result.error || !result.data?.id) {
        throw new Error(result.error?.message ?? "Email provider rejected the message")
      }
      return { id: result.data.id }
    },
  }
}
