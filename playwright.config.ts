import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Use the pre-installed Chromium in cloud sessions; elsewhere Playwright's own browser.
const preinstalled = '/opt/pw-browsers/chromium';

// A second run on the same machine can take another port: E2E_PORT=4176 npx playwright test
const port = Number(process.env.E2E_PORT ?? 4174);

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
    launchOptions: existsSync(preinstalled) ? { executablePath: preinstalled } : {},
  },
  webServer: { command: `npm run build && npx vite preview --port ${port} --strictPort`, port, reuseExistingServer: false, timeout: 120_000 },
});
