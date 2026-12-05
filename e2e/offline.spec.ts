import { expect, test } from '@playwright/test';

test('the game installs a service worker and loads with the network off', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
  // Wait until the worker controls the page and has stored every file.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 50; i++) {
      const keys = await caches.keys();
      const cache = keys[0] ? await caches.open(keys[0]) : undefined;
      if (cache && (await cache.keys()).length >= 5) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('The offline cache never filled.');
  });

  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();
  await context.setOffline(false);
});

test('the manifest names the app and its icons', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.name).toBe("Mark's Gambit");
  expect(m.display).toBe('standalone');
  for (const icon of m.icons) expect((await request.get('/' + String(icon.src).replace('./', ''))).ok()).toBe(true);
});
