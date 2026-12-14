import { expect, test } from '@playwright/test';

test('with no server address the online features are a card and the game calls nothing', async ({ page }) => {
  // The live site is built with the rooms server's address, so this check is for the plain build only.
  test.skip(!!process.env.E2E_LIVE, 'the live build has live rooms switched on');
  const errors: string[] = [];
  const foreign: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const home = new URL(test.info().project.use.baseURL ?? 'http://localhost').host;
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.host !== home) foreign.push(r.url());
  });
  page.on('websocket', (ws) => foreign.push(ws.url()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Play together/ }).click();

  // Live rooms show as one closed row with a lock. It cannot be pressed.
  const card = page.locator('.mg-row--closed');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Live rooms');
  await expect(card).toContainText('Coming in the next expansion');
  await expect(card).toBeDisabled();
  await expect(page.locator('[data-action^="online-"]')).toHaveCount(0);

  // Play by post still works beside it.
  await expect(page.getByRole('button', { name: /^Duel by post/ })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('the visit log: a switch in Settings, and a private page that needs the server', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Settings/ }).click();
  const share = page.locator('[data-key="shareVisits"]');
  await expect(share).toHaveText('Share when the game is played: On');
  await share.click();
  await expect(share).toHaveText('Share when the game is played: Off');
  await expect(page.getByText('the commander\'s first name, the battle and a random number for this device')).toBeVisible();
  await page.goto('/?visits');
  await expect(page.getByRole('heading', { name: 'Who played' })).toBeVisible();
  await page.fill('#visits-key', 'a-key-for-the-test-only');
  await page.getByRole('button', { name: 'Show who played' }).click();
  // The local build has no server address, so the page says so. The live build reads the log.
  if (!process.env.E2E_LIVE) await expect(page.locator('.warn-line')).toHaveText('This build has no server, so there is no visit log.');
  else await expect(page.locator('.warn-line')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
