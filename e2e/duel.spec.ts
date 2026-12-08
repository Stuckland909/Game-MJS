import { expect, test } from '@playwright/test';

test('pass and play: two players seal in turn behind a hand-over screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: /Pass and play/ }).click();
  await expect(page.getByRole('heading', { name: 'Pass and play' })).toBeVisible();

  // A device with no save can still pick the family: each comes under a starter calling until someone changes it here.
  await expect(page.locator('button[data-action="duel-mate"][data-id="justine"]')).toHaveCount(2);
  await expect(page.locator('.waiting-note')).toHaveCount(0);
  // The family stand first in the commander row, ahead of the ready commanders.
  await expect(page.locator('button[data-action="duel-hero"][data-p="0"]').first()).toHaveAttribute('data-id', 'cast:mark');

  // Player two swaps a companion. The duel waits until both parties are full.
  const start = page.getByRole('button', { name: 'Begin the duel' });
  await expect(start).toBeEnabled();
  await page.locator('button[data-action="duel-mate"][data-p="1"][data-id="maren"]').click();
  await expect(start).toBeDisabled();
  await page.locator('button[data-action="duel-mate"][data-p="1"][data-id="osric"]').click();
  await page.locator('button[data-action="duel-hero"][data-p="1"][data-id="ready:titan"]').click();
  await expect(start).toBeEnabled();
  await start.click();

  // The hand-over screen shows no field.
  await expect(page.getByRole('heading', { name: 'Pass the device to Player One' })).toBeVisible();
  await expect(page.locator('svg.board')).toHaveCount(0);
  await page.getByRole('button', { name: /I am Player One/ }).click();
  await expect(page.getByText("Player One's orders")).toBeVisible();
  // Player one sees their own party of four and plans a move.
  await page.locator('button[data-action="seal"]').click();

  // Player two plans on the mirrored field, then the turn resolves.
  await expect(page.getByRole('heading', { name: 'Pass the device to Player Two' })).toBeVisible();
  await expect(page.getByText('Player One has sealed orders. Now seal yours.')).toBeVisible();
  await page.getByRole('button', { name: /I am Player Two/ }).click();
  await expect(page.getByText("Player Two's orders")).toBeVisible();
  await page.locator('button[data-action="seal"]').click();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toContainText('Commander: Player Two');
  await page.locator('button[data-action="close-report"]').click();

  // Back to player one, who reads the same turn from their own side.
  await expect(page.getByRole('heading', { name: 'Pass the device to Player One' })).toBeVisible();
  await expect(page.getByText('A turn report is waiting for you.')).toBeVisible();
  await page.getByRole('button', { name: /I am Player One/ }).click();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toContainText('Commander: Player One');
  await page.locator('button[data-action="close-report"]').click();
  await expect(page.getByText(/Turn 2 of 20/)).toBeVisible();

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
