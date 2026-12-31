export const register = async () => {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { validateRuntimeEnv } = await import("@/server/config/env")
    validateRuntimeEnv()
  }
}
