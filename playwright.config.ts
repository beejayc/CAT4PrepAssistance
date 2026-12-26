import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // One server and one progress file, so tests run one after another.
  workers: 1,
  // Uses the installed Chrome. Set PW_CHANNEL=msedge to use Edge on Windows.
  use: { baseURL: 'http://127.0.0.1:4599', channel: process.env.PW_CHANNEL ?? 'chrome' },
  webServer: { command: 'npx tsx tests/e2e/server.ts', url: 'http://127.0.0.1:4599', reuseExistingServer: false },
});
