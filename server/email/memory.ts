import { createMemoryTransport, type EmailTransport } from "@/server/email/transport"

const globalStore = globalThis as typeof globalThis & {
  casecMemoryMail?: ReturnType<typeof createMemoryTransport>
}

export const getMemoryTransport = (): EmailTransport & {
  sent: ReturnType<typeof createMemoryTransport>["sent"]
} => {
  if (!globalStore.casecMemoryMail) {
    globalStore.casecMemoryMail = createMemoryTransport()
  }
  return globalStore.casecMemoryMail
}
