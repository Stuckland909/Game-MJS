import { expect, test } from '@playwright/test';

test('the rare stable lists four mounts, the progress of each feat and the level a rider needs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').click();

  // A new commander holds none of them.
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  const stable = page.locator('.stable');
  await expect(stable.getByRole('heading', { name: 'The rare stable' })).toBeVisible();
  await expect(stable.locator('li')).toHaveCount(4);
  await expect(stable.getByText('Not yet earned.')).toHaveCount(4);
  await expect(stable.getByText('Not yet earned. Progress: 0 of 4.')).toBeVisible();
  await expect(stable.getByText('Not yet earned. Progress: 0 of 3.')).toBeVisible();

  // Feats in progress and an Olophant held by a commander too young to ride it.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    const s = raw.slots[raw.active];
    s.feats = { flawless: ['m1-laying-plans', 'm2-attack-by-stratagem', 'm3-weak-points-and-strong'], wagers: ['m2-attack-by-stratagem'] };
    s.gear = { olophant: 2 };
    s.sheet.kit = { mount: { id: 'olophant', tier: 2 } };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  await expect(stable.getByText('Progress: 3 of 4.')).toBeVisible();
  await expect(stable.getByText('Progress: 1 of 3.')).toBeVisible();
  await expect(stable.getByText('In your stable. It waits for a rider of level 15.')).toBeVisible();
  await expect(page.locator('.kit').first()).toContainText('In battle: Trample and Tusk Wall. Needs a rider of level 15.');

  // At level 15 the wait is over.
  await page.evaluate(() => (window as unknown as { __mg: { grantXp: (n: number) => void } }).__mg.grantXp(1400));
  await expect(stable.getByText('In your stable.', { exact: false })).toBeVisible();
  await expect(stable.getByText('It waits for a rider')).toHaveCount(0);
  expect(errors).toEqual([]);
});
