import { defineConfig } from "playwright/test"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "customiser.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  timeout: 120000,
  use: {
    baseURL: process.env.BASE_URL ?? "http://127.0.0.1:3000",
  },
})
