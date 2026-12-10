import { expect, test } from '@playwright/test';
import { begin } from './start';

/** Every picture on the page has loaded, and none came from another site. */
async function picturesLoaded(page: import('@playwright/test').Page, selector: string): Promise<number> {
  const imgs = page.locator(selector);
  const n = await imgs.count();
  // Pictures below the fold load as the page is scrolled to them, so scroll to each one.
  for (let i = 0; i < n; i++) await imgs.nth(i).evaluate((el) => el.scrollIntoView({ block: "center" }));
  for (let i = 0; i < n; i++) await expect.poll(() => imgs.nth(i).evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
  return n;
}

test('the painted art loads from the game itself: title, briefing, stable and the clash', async ({ page, baseURL }) => {
  const errors: string[] = [];
  const foreign: string[] = [];
  const home = new URL(baseURL!).host;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.host !== home) foreign.push(r.url());
  });

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  expect(await picturesLoaded(page, '.mg-hero img')).toBe(1);
  await expect(page.getByRole('heading', { name: "Mark's Gambit" })).toBeVisible();

  await begin(page);
  expect(await picturesLoaded(page, '.dispatch-art')).toBe(1);
  // The first briefing shows the Greywater ford itself, with words for a reader who cannot see it.
  await expect(page.locator('.dispatch-art.place-art')).toHaveAttribute('src', /place-m1-laying-plans/);
  await expect(page.locator('.dispatch-art.place-art')).toHaveAttribute('alt', /^The Greywater ford at dawn/);

  // The stable shows the eight mounts the peoples breed and all four rare mounts, each with its painting and a description for a reader who cannot see it.
  await page.locator('button[data-action="title"]').click();
  await page.getByRole('button', { name: 'Your sheet' }).click();
  expect(await picturesLoaded(page, '.stable img.mount-art')).toBe(12);
  for (const alt of await page.locator('.stable img.mount-art').evaluateAll((els) => els.map((el) => el.getAttribute('alt') ?? ''))) expect(alt.length).toBeGreaterThan(20);

  // The clash: a painted field, the enemy and the commander's hands.
  await page.locator('button[data-action="title"]').click();
  await page.locator('button[data-action="continue"], button[data-action="campaign"]').first().click();
  if (await page.getByRole('button', { name: 'Take command' }).count()) await page.getByRole('button', { name: 'Take command' }).click();
  else {
    await page.locator('button[data-action="mission"]:not([disabled])').first().click();
    if (await page.locator('button[data-action="march-go"]').count()) await page.locator('button[data-action="march-go"]').first().click();
    await page.getByRole('button', { name: 'Take command' }).click();
  }
  const offer = page.locator('button[data-action="clash-open"]');
  for (let i = 0; i < 12 && !(await offer.count()); i++) {
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot(): void } }).__mg.sealWithBot());
    const close = page.locator('button[data-action="close-report"]');
    if (await close.count()) await close.click();
  }
  await offer.first().click();
  const scene = page.locator('.clash-scene');
  await expect(scene).toHaveAttribute('aria-label', /Enemy .+ HP\./);
  expect(await picturesLoaded(page, '.clash-scene img')).toBe(3);
  // The enemy stands inside the scene, not off its edge.
  const box = await scene.boundingBox();
  const foe = await page.locator('.clash-foe').boundingBox();
  expect(foe!.y).toBeGreaterThanOrEqual(box!.y - 1);
  expect(foe!.y + foe!.height).toBeLessThanOrEqual(box!.y + box!.height + 1);

  // A choice shows the strike once, and the words still tell it.
  await page.locator('button.clash-choice:not([disabled])').first().click();
  await expect(page.locator('.clash-log li').first()).toBeVisible();

  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});
