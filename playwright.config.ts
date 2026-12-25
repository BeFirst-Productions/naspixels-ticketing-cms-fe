import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

// The golden paths (Backend/docs/SCAFFOLD.md step 12) in a real browser against a throwaway stack: a fresh in-memory database with
// the seed and the API on :4100 (Backend/api/test/e2e-server.ts), and a production build of this app on :3300 (in .next-e2e),
// so it runs beside `pnpm dev`. The seed password and the signing secret are made up for each run and never written down.
const WEB = 3300;
const API = 4100;
process.env.E2E_BASE ??= `http://localhost:${WEB}`;
process.env.E2E_PASSWORD ??= `e2e-${randomUUID()}`;
process.env.E2E_SECRET ??= randomUUID() + randomUUID();
process.env.E2E_OUTBOX ??= join(tmpdir(), `nas-e2e-${randomUUID()}`, "outbox.jsonl");
const shared = { APP_URL: process.env.E2E_BASE, JWT_SECRET: process.env.E2E_SECRET };

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  // Google Chrome as installed (GitHub's runners have it too), with a fresh profile per test
  use: { baseURL: process.env.E2E_BASE, channel: "chrome", trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: [
    { command: "node test/e2e-server.ts", cwd: "../Backend/api", url: `http://127.0.0.1:${API}/api/me`, timeout: 180_000, env: { ...shared, PORT: `${API}` }, stdout: "pipe" },
    {
      command: `next build && next start -p ${WEB}`,
      port: WEB,
      timeout: 300_000,
      env: { ...shared, API_URL: `http://127.0.0.1:${API}`, NEXT_DIST_DIR: ".next-e2e" },
    },
  ],
});
