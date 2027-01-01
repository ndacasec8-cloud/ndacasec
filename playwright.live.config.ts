import { defineConfig } from "playwright/test"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "live.spec.ts",
  timeout: 180000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { channel: "chrome" } },
    { name: "firefox", use: { browserName: "firefox" }, grep: /core flow/ },
  ],
})
