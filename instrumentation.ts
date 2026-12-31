export const register = async () => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateRuntimeEnv } = await import("@/server/config/env")
    validateRuntimeEnv()
  }
}
