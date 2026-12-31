import { defineConfig } from "playwright/test"

export default defineConfig({
  testDir: "./e2e",
  timeout: 120000,
  use: {
    baseURL: process.env.BASE_URL,
    channel: "chrome",
  },
})
