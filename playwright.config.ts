import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Use the pre-installed Chromium in cloud sessions; elsewhere Playwright's own browser.
const preinstalled = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:4174',
    trace: 'off',
    launchOptions: existsSync(preinstalled) ? { executablePath: preinstalled } : {},
  },
  webServer: { command: 'npm run build && npx vite preview --port 4174 --strictPort', port: 4174, reuseExistingServer: false, timeout: 120_000 },
});
