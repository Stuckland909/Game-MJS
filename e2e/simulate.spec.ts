import { expect, test } from '@playwright/test';

test('a battle can be simulated: the reports are printed and the score is halved', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await expect(page.getByText('the score is halved')).toBeVisible();
  await page.getByRole('button', { name: 'Have it simulated' }).click();

  // Every turn has its report, folded, with the last one open.
  await expect(page.getByText(/^Simulated battle\. Chapter I/)).toBeVisible();
  const turns = page.locator('details.sim-turn');
  expect(await turns.count()).toBeGreaterThan(1);
  await expect(turns.last()).toHaveAttribute('open', '');
  await expect(page.getByText(/^(Victory|Defeat) in \d+ turns?\./)).toBeVisible();
  await turns.first().locator('summary').click();
  await expect(turns.first().locator('ol li').first()).toBeVisible();

  // The debrief shows the halved score.
  await page.getByRole('button', { name: 'Read the debrief' }).click();
  await expect(page.getByRole('heading', { name: /^(Victory|Defeat)$/ })).toBeVisible();
  const table = page.locator('.score-table');
  await expect(table).toContainText('Simulated battle');
  await expect(table).toContainText('x 0.5');
  const cells = await table.locator('tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.children[0]!.textContent!.split(/[:(]/)[0]!.trim(), r.children[1]!.textContent!])));
  const num = (k: string): number => Number(String(cells[k]).replace(/[^\d.]/g, ' ').trim().split(/\s+/)[0]);
  expect(num('Score')).toBe(Math.round((num('Outcome') + num('Economy') + num('Art')) * num('Difficulty') * 0.5));

  // A simulated battle leaves nothing to continue.
  await page.locator('button[data-action="title"]').last().click();
  await expect(page.locator('button[data-action="continue"]')).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
