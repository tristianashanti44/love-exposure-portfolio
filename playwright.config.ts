import { defineConfig } from '@playwright/test';

const baseURL = new URL(process.env.LOVE_EXPOSURE_E2E_APP_URL ?? 'http://127.0.0.1:3138');
if (baseURL.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(baseURL.hostname)) {
  throw new Error("Playwright must target a loopback app.");
}

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 12_000 },
  use: { baseURL: baseURL.origin, browserName: 'chromium' },
});
