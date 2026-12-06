import { expect, test, type Page } from '@playwright/test';

/** Scrolls to every picture, then checks each one has loaded. Returns how many there were. */
async function loaded(page: Page, selector: string): Promise<number> {
  const imgs = page.locator(selector);
  const n = await imgs.count();
  for (let i = 0; i < n; i++) await imgs.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  for (let i = 0; i < n; i++) await expect.poll(() => imgs.nth(i).evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
  return n;
}

/** Every picture on the page carries a width, a height and alt text. */
async function wellFormed(page: Page): Promise<void> {
  const bad = await page.locator('.picture img, .chron-art').evaluateAll((els) => els.filter((el) => !el.getAttribute('alt') || !el.getAttribute('width') || !el.getAttribute('height')).length);
  expect(bad).toBe(0);
}

test('the painted cast shows on the title, in the creator and on the sheet, from this site alone', async ({ page, baseURL }) => {
  const errors: string[] = [];
  const foreign: string[] = [];
  const home = new URL(baseURL!).host;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.host !== home) foreign.push(r.url());
  });

  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // Quick start shows Mark in his first look.
  await expect(page.locator('.title-cast img')).toHaveAttribute('alt', 'Mark as a novice wizard in a plain navy robe with a wooden staff');
  expect(await loaded(page, '.title-cast img')).toBe(1);

  await page.getByRole('button', { name: 'Create your commander' }).click();
  await page.locator('#cr-name').fill('Mark');
  const next = page.locator('button[data-action="cr-next"]');
  await next.click();
  // The eight peoples, each with a tile of one height.
  expect(await loaded(page, 'button[data-action="cr-race"] .picture img')).toBe(8);
  const heights = await page.locator('button[data-action="cr-race"] .picture img').evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
  expect(heights.length).toBe(1);
  await wellFormed(page);

  await page.locator('button[data-action="cr-race"][data-id="orc"]').click();
  await next.click();
  // Fourteen classes, each as painted and in full colour. The chosen class shows its three tiers.
  await page.locator('button[data-action="cr-class"][data-id="druid"]').click();
  expect(await loaded(page, 'button[data-action="cr-class"] > .picture img')).toBe(14);
  await expect(page.locator('button[data-action="cr-class"] > .picture.sketch')).toHaveCount(0);
  const strip = page.locator('button[data-action="cr-class"][data-id="druid"] .tier-strip .picture');
  await expect(strip).toHaveCount(3);
  // An Orc Druid is painted: full colour. An Orc Wizard is not: three ledger sketches, and the card says so.
  await expect(page.locator('button[data-action="cr-class"][data-id="druid"] .tier-strip .picture.sketch')).toHaveCount(0);
  await page.locator('button[data-action="cr-class"][data-id="wizard"]').click();
  await expect(page.locator('button[data-action="cr-class"][data-id="wizard"] .tier-strip .picture.sketch')).toHaveCount(3);
  await expect(page.locator('button[data-action="cr-class"][data-id="wizard"] .tier-note')).toContainText('no Orc Wizard is painted yet');
  const filter = await page.locator('.tier-strip .picture.sketch img').first().evaluate((el) => getComputedStyle(el).filter);
  expect(filter).toContain('grayscale');
  // The three tiers fit the card on any screen.
  const fits = await page.locator('button[data-action="cr-class"][data-id="wizard"]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);
  await wellFormed(page);

  expect(errors).toEqual([]);
  expect(foreign).toEqual([]);
});

test('the hero portrait changes at level 10 and at level 20', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  const look = async (level: number): Promise<string> => {
    await page.evaluate((l) => (window as unknown as { __mg: { become: (c: string, l: number, s?: string) => void } }).__mg.become('wizard', l, l >= 10 ? 'arcane' : undefined), level);
    await page.goto('/?e2e&art=on');
    await page.locator('button[data-action="sheet"]').last().click();
    const img = page.locator('.hero-art .picture img');
    await expect(img).toBeVisible();
    await expect(page.locator('.hero-art .picture.sketch')).toHaveCount(0);
    return (await img.getAttribute('alt')) ?? '';
  };
  expect(await look(9)).toMatch(/novice wizard/);
  expect(await look(10)).toMatch(/arcane wizard/);
  expect(await look(19)).toMatch(/arcane wizard/);
  expect(await look(20)).toMatch(/archmage/);
});

test('the party shows each companion, with a sketch where the painting and the game disagree', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  // The Chronicler stands in full for the opening.
  expect(await loaded(page, '.chronicler .chron-figure')).toBe(1);
  expect(await loaded(page, '.party-line .picture img')).toBe(4);
  // Kenny is painted as the game describes him. Jus and Ety are painted in each other's class, so they show as sketches.
  await expect(page.locator('.party-line .picture.sketch')).toHaveCount(2);
  await page.locator('button[data-action="party-open"]').click();
  // Thirteen on the roster: nine with a picture, four with a crest card. No broken picture anywhere.
  await expect(page.locator('button.party-card .picture')).toHaveCount(13);
  expect(await loaded(page, 'button.party-card .picture img')).toBe(9);
  await expect(page.locator('button.party-card .picture.bare .crest-card')).toHaveCount(4);
  await wellFormed(page);
});

test('a picture that fails to load gives way to the crest card', async ({ page }) => {
  await page.route('**/assets/cast/mark-t1-*', (r) => r.abort());
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const fig = page.locator('.title-cast .picture');
  await expect(fig).toHaveClass(/bare/);
  await expect(fig.locator('.crest-card')).toBeVisible();
  await expect(fig.locator('.crest-card')).toContainText('Mark');
  await expect(fig.locator('img')).toBeHidden();
});

test('with painted art switched off no screen holds a picture', async ({ page }) => {
  await page.goto('/?e2e&art=off');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.picture, .chron-art')).toHaveCount(0);
  await page.getByRole('button', { name: /Quick start/ }).click();
  await expect(page.locator('.picture, .chron-art')).toHaveCount(0);
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();
});

test('the pictures of the current save are there with the network off', async ({ page, context }) => {
  await page.goto('/?art=on');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
  // The worker keeps each picture as it loads. After first paint the game warms the ones this save needs.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 150; i++) {
      const keys = await caches.keys();
      const cache = keys[0] ? await caches.open(keys[0]) : undefined;
      const cast = cache ? (await cache.keys()).filter((r) => r.url.includes('/assets/cast/')).length : 0;
      // Eight race tiles, four Chronicler files and Mark's three looks at the least.
      if (cast >= 15) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('The painted cast never reached the offline cache.');
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  expect(await loaded(page, '.title-cast img')).toBe(1);
  await page.getByRole('button', { name: /Quick start/ }).click();
  expect(await loaded(page, '.chronicler .chron-figure')).toBe(1);
  await context.setOffline(false);
});
