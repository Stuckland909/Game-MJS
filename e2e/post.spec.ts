import { expect, test, type Page } from '@playwright/test';

/** Have battles simulated until one is won. Easy difficulty wins most of them. */
async function simulateToVictory(page: Page): Promise<void> {
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'Have it simulated' }).click();
    await page.getByRole('button', { name: 'Read the debrief' }).click();
    if (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) return;
    await page.locator('button[data-action="retry"]').click();
  }
  throw new Error('no simulated win in eight tries');
}

test('a score code is fought again on another device before the board accepts it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await simulateToVictory(page);

  // The winner shares the score: a link and a code.
  await page.getByRole('button', { name: 'Share this score' }).click();
  await expect(page.getByRole('heading', { name: 'Play by post' })).toBeVisible();
  const link = await page.locator('#post-link').inputValue();
  const code = await page.locator('#post-code').inputValue();
  expect(code.startsWith('MGP1.')).toBe(true);
  expect(link.endsWith(`#p=${code}`)).toBe(true);
  expect(link.length).toBeLessThan(2000);

  // Another device: an empty board. The link is opened, the battle is fought again and the score lands on the board.
  await page.evaluate(() => localStorage.removeItem('mg.scores.v2'));
  await page.goto('about:blank');
  await page.goto(`/?e2e#p=${code}`);
  await expect(page.getByText(/^Confirmed\. The battle was fought again here and Mark scored \d+ on The Ford at Greywater\. The score is on the board\.$/)).toBeVisible();
  expect(page.url()).not.toContain('MGP1');
  await page.getByRole('button', { name: 'Hall of Commanders' }).click();
  await expect(page.getByText('By score code.').first()).toBeVisible();

  // The same code a second time adds nothing.
  await page.locator('button[data-action="post"]').click();
  await page.locator('#post-in').fill(code);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByText(/The board already held it\.$/)).toBeVisible();

  // A damaged code and a doctored one are both refused.
  await page.locator('#post-in').fill('MGP1.not-a-code<script>alert(1)</script>');
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('.warn-line')).toBeVisible();
  await page.locator('#post-in').fill(code.slice(0, -6));
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('.warn-line')).toBeVisible();

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('the Weekly Dispatch is one fixed battle that scores on the week board only', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();
  const xpBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1')!).slots[0].sheet.xp);

  await page.getByRole('button', { name: 'The Weekly Dispatch' }).click();
  await expect(page.getByRole('heading', { name: 'The Weekly Dispatch' })).toBeVisible();
  await expect(page.getByText('No score posted yet.')).toBeVisible();
  await expect(page.getByText(/^No one has posted a score this week\./)).toBeVisible();
  await page.getByRole('button', { name: 'Take the field' }).click();
  // The dispatch offers no wager.
  await expect(page.locator('.wager')).toHaveCount(0);
  const choice = page.locator('button[data-action="choice-pick"]').first();
  if (await choice.count()) await choice.click();
  await page.getByRole('button', { name: 'Have it simulated' }).click();
  await page.getByRole('button', { name: 'Read the debrief' }).click();
  await expect(page.getByText(/^The Weekly Dispatch, week \d+ of \d{4}\./)).toBeVisible();
  const won = (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) > 0;

  // No experience and no campaign progress either way.
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1')!).slots[0]);
  expect(after.sheet.xp).toBe(xpBefore);
  expect(Object.keys(after.wins)).toEqual([]);
  expect(after.battle).toBeUndefined();

  await page.getByRole('button', { name: "The week's board" }).click();
  if (won) {
    await expect(page.locator('.hall-table tr')).toHaveCount(1);
    await expect(page.getByText(/holds the week with|The best score this week is/)).toBeVisible();
    // A dispatch score stays off the mission boards.
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Hall of Commanders' }).click();
    await expect(page.locator('.hall-table')).toHaveCount(0);
  } else {
    await expect(page.getByText('No score posted yet.')).toBeVisible();
  }
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
