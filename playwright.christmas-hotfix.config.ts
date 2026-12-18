import { defineConfig, devices } from "@playwright/test";
// Collaudo hotfix Christmas: backend MOCK locale + next dev. PW_CHROME facoltativo (Chrome di sistema).
//   node tests/helpers/christmas-mock-backend.mjs 4010
//   API_BASE_URL=http://127.0.0.1:4010 API_BASE_URL_DEV=http://127.0.0.1:4010 npx next dev -p 3117
//   E2E_BASE_URL=http://localhost:3117 npx playwright test -c playwright.christmas-hotfix.config.ts
const launchOptions = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME, args: ["--no-sandbox"] } : { args: ["--no-sandbox"] };
export default defineConfig({ testDir: "./tests", testMatch: "christmas-hotfix.spec.ts", timeout: 120000, expect: { timeout: 20000 }, workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3117", trace: "retain-on-failure", launchOptions },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] } }], reporter: "list" });
