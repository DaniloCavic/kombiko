import { defineConfig, devices } from "@playwright/test";

// Varijable iz .env (DATABASE_URL, CRON_SECRET) – testovi čitaju i menjaju lokalnu bazu.
try {
  process.loadEnvFile(".env");
} catch {}

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

/**
 * E2E testovi glavnih tokova (Sprint 7). Pokretanje: `pnpm e2e`.
 * Treba lokalna baza sa demo podacima (`pnpm db:seed` uz SEED_DEMO=1).
 * Ako server već radi na :3000, koristi se on; inače se pokreće `pnpm dev`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "off",
    locale: "sr-Latn-RS",
    timezoneId: "Europe/Belgrade",
    ...devices["Pixel 7"],
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "pnpm dev",
        url: `${baseURL}/api/health`,
        reuseExistingServer: true,
        timeout: 180_000,
        env: {
          TURNSTILE_DISABLED: "1",
          NEXT_PUBLIC_TURNSTILE_DISABLED: "1",
        },
      },
});
