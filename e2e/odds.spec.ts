import { expect, test } from '@playwright/test';

test('the Kit panel states the drop chances and what each tier is worth', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();
  await page.locator('button[data-action="sheet"]').first().click();
  const odds = page.locator('details.odds');
  await odds.locator('summary').click();
  await expect(odds).toContainText('Each defeated enemy has a 10% chance to drop a piece. A boss always drops one.');
  await expect(odds.locator('li')).toHaveCount(3);
  await expect(odds.locator('li').nth(0)).toContainText('Common · rating 10 Numbers x1. From an enemy 70%, from a boss 0%');
  await expect(odds.locator('li').nth(2)).toContainText('Rare · rating 24 Numbers x2.4. From an enemy 4%, from a boss 35%');
  expect(errors).toEqual([]);
});
