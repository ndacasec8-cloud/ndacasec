export type EmailMessage = {
  to: string
  subject: string
  text: string
  html: string
}

export type EmailTransport = {
  send: (message: EmailMessage) => Promise<{ id: string }>
}

export type SentEmail = EmailMessage & { id: string }

export const createMemoryTransport = (): EmailTransport & { sent: SentEmail[] } => {
  const sent: SentEmail[] = []
  return {
    sent,
    send: async (message) => {
      const id = `memory-${sent.length + 1}`
      sent.push({ ...message, id })
      return { id }
    },
  }
}
