import { defineConfig } from "playwright/test"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "admin-filters.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  timeout: 120000,
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    actionTimeout: 15000,
  },
})
