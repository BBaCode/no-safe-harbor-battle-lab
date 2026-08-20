import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", fullyParallel: false, retries: 0, reporter: "list", timeout: 45_000,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npm run db:migrate && npm run db:seed && npm run start -- --port 3100", url: "http://127.0.0.1:3100", reuseExistingServer: true, timeout: 120_000, env: { DATABASE_URL: "file:data/e2e.db", TURSO_DATABASE_URL: "", TURSO_AUTH_TOKEN: "" } },
});
