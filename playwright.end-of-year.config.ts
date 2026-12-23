import { defineConfig, devices } from "@playwright/test";
// Collaudo Speciale Fine Anno: backend MOCK locale + next dev. PW_CHROME facoltativo (Chrome di sistema).
//   node tests/helpers/end-of-year-mock-backend.mjs 4011
//   API_BASE_URL=http://127.0.0.1:4011 API_BASE_URL_DEV=http://127.0.0.1:4011 npx next dev -p 3118
//   E2E_BASE_URL=http://localhost:3118 npx playwright test -c playwright.end-of-year.config.ts
const launchOptions = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME, args: ["--no-sandbox"] } : { args: ["--no-sandbox"] };
export default defineConfig({ testDir: "./tests", testMatch: "end-of-year.spec.ts", timeout: 120000, expect: { timeout: 20000 }, workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3118", trace: "retain-on-failure", launchOptions },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] } }], reporter: "list" });
