import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// Local overrides and test accounts take precedence over the shared defaults.
dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env', quiet: true });

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';

/**
 * E2E tests only — `e2e/**\/*.spec.ts`.
 * Unit/component tests live in `tests/**\/*.test.ts(x)` and run under Vitest.
 *
 * The app is locale-prefixed (default `vi`), so every path in a test must be
 * written with its prefix: `/vi/login`, `/en/dashboards`.
 *
 * Specs exercise the real NestJS development gateway through Next.js. The
 * backend must accept empty CAPTCHA tokens for test sign-ins. Run one local suite
 * at a time because the specs share test accounts and mutate event data.
 * Run it yourself before pushing: `pnpm test:e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  // No retries: a green-on-retry run against a real backend hides the flake instead of
  // reporting it, and there is no CI here to keep unblocked.
  retries: 0,
  // Every worker shares one dev server and one real backend account, so this is a
  // reliability setting, not a speed dial. Left at Playwright's default (half the CPU
  // cores — 8 on a 16-core machine) the wizard's shell renders while its data-dependent
  // body does not, and specs fail on controls that exist but never become enabled.
  // Measured 2026-07-30 on the events suite: 8 workers → 5 failed in 1.8min;
  // 2 workers → 0 failed in 2.7min; 1 worker → 0 failed in 4.4min.
  workers: 2,
  reporter: [['html', { open: 'never' }], ['list']],
  // `next dev` compiles each route on first request, which can take several seconds.
  // 5s (the Playwright default) is not enough for a route's first navigation. See the
  // `webServer` note below for why a prebuilt server is not an option here.
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    // `on-first-retry` would never fire now that `retries` is 0 — keep the trace of the
    // run that actually failed, since there is no second attempt to capture one.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'vi-VN',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Reuse an existing Next.js dev server or start one for this suite.
    command: 'pnpm dev',
    url: BASE_URL,
    // An already-running `pnpm dev` on this port is reused, so the suite starts instantly
    // while you have the app open. Nothing else may occupy :3000 during a run.
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
