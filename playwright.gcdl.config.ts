import { defineConfig, devices } from "@playwright/test";
// Landing Cloud Digital Leader contro una build di produzione locale e il backend sintetico tests/helpers/gcdl-backend.mjs.
export default defineConfig({
  testDir: "./tests", testMatch: "gcdl-landing.spec.ts", workers: 1, retries: 0, timeout: 60000, outputDir: ".tmp/gcdl-browser",
  use: { channel: "chrome", baseURL: process.env.GCDL_BASE_URL || "http://127.0.0.1:3470", serviceWorkers: "block", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "mobile-small", use: { ...devices["Pixel 7"], viewport: { width: 320, height: 640 } } },
  ],
  reporter: [["list"]],
});
