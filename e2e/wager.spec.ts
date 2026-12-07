import { expect, test } from '@playwright/test';
import { begin } from './start';

test("the Chronicler's question and wager shape the battle and survive a reload", async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);

  // Mission one asks nothing, but it does offer a wager.
  await expect(page.getByRole('heading', { name: 'The Chronicler asks' })).toHaveCount(0);
  await expect(page.locator('.wager')).toContainText('A wager');
  await expect(page.locator('.wager').getByRole('heading')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Take command' })).toBeEnabled();
  await page.locator('button[data-action="title"]').click();

  // One recorded win opens mission two.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    const s = raw.slots[raw.active];
    s.wins['m1-laying-plans'] = { best: 700, difficulty: 'easy', turns: 6 };
    s.sheet.xp = 300;
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await page.locator('button.card[data-id="m2-attack-by-stratagem"]').click();
  await page.locator('button[data-action="march-go"][data-how="road"]').click();

  // The question has two answers and the battle waits for one.
  await expect(page.getByRole('heading', { name: 'The Chronicler asks' })).toBeVisible();
  await expect(page.locator('button[data-action="choice-pick"]')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Take command' })).toBeDisabled();
  await expect(page.getByText('Answer the Chronicler before you take command.')).toBeVisible();
  const dusk = page.locator('button[data-action="choice-pick"][data-id="dusk"]');
  await dusk.click();
  await expect(dusk).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Take command' })).toBeEnabled();

  // The wager is optional and can be withdrawn.
  const wager = page.locator('button[data-action="wager-toggle"]');
  await expect(wager).toHaveText('Accept the wager');
  await wager.click();
  await expect(wager).toHaveAttribute('aria-pressed', 'true');
  await wager.click();
  await expect(wager).toHaveAttribute('aria-pressed', 'false');
  await wager.click();

  await page.getByRole('button', { name: 'Take command' }).click();
  const conditions = page.locator('.conditions');
  await expect(conditions).toContainText('Your party sees 1 hex less.');
  await expect(conditions).toContainText('Wager,');

  // The answer and the wager are saved with the battle.
  await page.reload();
  await page.locator('button[data-action="continue"]').click();
  await expect(page.locator('.conditions')).toContainText('Your party sees 1 hex less.');
  await expect(page.locator('.conditions')).toContainText('Wager,');
  const save = await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    return raw.slots[raw.active].battle;
  });
  expect(save.choice).toBe('dusk');
  expect(typeof save.gambit).toBe('string');

  // Nothing overflows on a phone.
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
