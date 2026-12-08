import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Use the pre-installed Chromium in cloud sessions; elsewhere Playwright's own browser.
const preinstalled = '/opt/pw-browsers/chromium';

// A second run on the same machine can take another port: E2E_PORT=4176 npx playwright test
const port = Number(process.env.E2E_PORT ?? 4174);

// A check of the site as players get it: E2E_LIVE=https://the-address npx playwright test mission1
// No local server is built or started. A proxy named in HTTPS_PROXY is used.
const live = process.env.E2E_LIVE?.replace(/\/+$/, '');
const proxy = live ? (process.env.HTTPS_PROXY ?? process.env.https_proxy) : undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  use: {
    baseURL: live ?? `http://localhost:${port}`,
    trace: 'off',
    launchOptions: { ...(existsSync(preinstalled) ? { executablePath: preinstalled } : {}), ...(proxy ? { proxy: { server: proxy } } : {}) },
  },
  ...(live ? {} : { webServer: { command: `npm run build && npx vite preview --port ${port} --strictPort`, port, reuseExistingServer: false, timeout: 120_000 } }),
});
