import { defineConfig, devices } from "@playwright/test";
import { e2eAuth } from "./e2e/auth-fixture";
export default defineConfig({
  testDir: "./e2e", fullyParallel: false, retries: 0, reporter: "list", timeout: 45_000,
  use: { baseURL: e2eAuth.baseUrl, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npm run db:migrate && npm run db:seed && npm run start -- --port 3100", url: e2eAuth.baseUrl, reuseExistingServer: true, timeout: 120_000, env: { DATABASE_URL: "file:data/e2e.db", TURSO_DATABASE_URL: "", TURSO_AUTH_TOKEN: "", GITHUB_ID: "e2e-client-id", GITHUB_SECRET: "e2e-client-secret", NEXTAUTH_URL: e2eAuth.baseUrl, NEXTAUTH_SECRET: e2eAuth.secret, ALLOWED_GITHUB_IDS: e2eAuth.githubId } },
});
