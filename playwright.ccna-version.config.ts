import { defineConfig, devices } from "@playwright/test";
// Selettore CCNA v1.1/v2.0 contro una build di produzione locale. API del browser intercettate: nessun backend reale.
// CCNA_SELECTOR=on richiede una build con NEXT_PUBLIC_CCNA_V2_SELECTOR_ENABLED=1; altrimenti si verifica il comportamento spento.
export default defineConfig({
  testDir: "./tests", testMatch: "ccna-version-selector.spec.ts", workers: 1, retries: 0, timeout: 90000, outputDir: ".tmp/ccna-version",
  use: { channel: process.env.CHROME ? undefined : "chrome", launchOptions: { executablePath: process.env.CHROME }, baseURL: process.env.CCNA_BASE_URL || "http://127.0.0.1:3501", serviceWorkers: "block" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 320, height: 640 } } },
  ],
  reporter: [["list"]],
});
