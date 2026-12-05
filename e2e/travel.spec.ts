import { expect, test } from '@playwright/test';

test('a mount shortens the march and the banner follows the company', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').click();

  // One win opens mission two, and a Hill Mule goes into the kit.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    const s = raw.slots[raw.active];
    s.wins['m1-laying-plans'] = { best: 700, difficulty: 'easy', turns: 6 };
    s.sheet.xp = 300;
    s.gear = { 'hill-mule': 0 };
    s.sheet.kit = { mount: { id: 'hill-mule', tier: 0 } };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.locator('.campaign-map .camp')).toHaveCount(1);
  await expect(page.locator('button.card[data-id="m1-laying-plans"]')).toContainText('The company is camped here.');
  await expect(page.locator('button.card[data-id="m2-attack-by-stratagem"]')).toContainText('26 leagues from camp, 3 days on the road.');

  await page.locator('button.pin[data-id="m2-attack-by-stratagem"]').click();
  await expect(page.getByRole('heading', { name: 'The march' })).toBeVisible();
  await expect(page.getByText('On foot: 4 days.')).toBeVisible();
  await expect(page.getByText('With the Hill Mule: 3 days, 1 day saved.')).toBeVisible();
  await expect(page.getByText('Saddlebags: 2.')).toBeVisible();
  await expect(page.locator('.chronicler')).toContainText('Hill Mule');

  // Back to the map spends nothing.
  await page.getByRole('button', { name: 'Back to the map' }).click();
  await expect(page.getByText('Days on the road: 0.')).toBeVisible();
  await page.locator('button.pin[data-id="m2-attack-by-stratagem"]').click();
  await page.getByRole('button', { name: 'March, 3 days' }).click();
  await expect(page.getByRole('heading', { name: 'Saltmarsh' }).or(page.getByRole('heading', { name: /Stratagem/ })).first()).toBeVisible();

  // The company now camps at mission two, and mission one is the march.
  await page.locator('button[data-action="title"]').first().click();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.getByText('The company is camped at Saltmarsh. Days on the road: 3.')).toBeVisible();
  await expect(page.locator('button.card[data-id="m1-laying-plans"]')).toContainText('26 leagues from camp');
  expect(errors).toEqual([]);
});
