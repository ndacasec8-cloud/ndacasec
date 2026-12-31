export const nextWorkerDelay = (input: {
  failed: boolean
  currentDelayMs: number
  baseDelayMs?: number
  maxDelayMs?: number
}): number => {
  const base = input.baseDelayMs ?? 2000
  const max = input.maxDelayMs ?? 30000
  if (!input.failed) return base
  return Math.min(max, Math.max(base, input.currentDelayMs) * 2)
}

export const workerErrorFields = (error: unknown): { error: string; code?: string } => {
  if (error instanceof Error) {
    const code =
      "code" in error && typeof error.code === "string" ? error.code : undefined
    return code ? { error: error.message, code } : { error: error.message }
  }
  return { error: "Worker loop error" }
}
