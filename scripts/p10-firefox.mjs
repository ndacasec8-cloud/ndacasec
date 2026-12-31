import { firefox } from "playwright"

const base = process.env.APP_URL ?? "http://localhost:3000"
const browser = await firefox.launch({ headless: true })
const page = await browser.newPage()
const pages = ["/", "/login", "/opportunities", "/events", "/resources"]
const results = []
for (const path of pages) {
  const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" })
  results.push({ path, status: response?.status() ?? 0, title: await page.title() })
}
await browser.close()
console.log(JSON.stringify(results, null, 2))
if (results.some((row) => row.status !== 200)) process.exit(1)
