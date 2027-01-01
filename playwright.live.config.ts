import { defineConfig } from "playwright/test"

export default defineConfig({
  testDir: "./e2e",
  timeout: 180000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL,
  },
  projects: [
    { name: "chromium", use: { channel: "chrome" } },
    { name: "firefox", use: { browserName: "firefox" }, grep: /core flow/ },
  ],
})
