import { expect, test } from '@playwright/test';

test('the campaign map opens missions in order and mission six offers spy tokens', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').click();

  // A new commander sees mission one open and the rest locked.
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.getByRole('heading', { name: 'The campaign' })).toBeVisible();
  await expect(page.getByText('Missions won: 0 of 7.')).toBeVisible();
  await expect(page.locator('button.card[data-id="m2-attack-by-stratagem"]')).toBeDisabled();
  await expect(page.locator('button.card[data-id="m1-laying-plans"]')).toBeEnabled();

  // Five recorded wins open mission six.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    const s = raw.slots[raw.active];
    for (const id of ['m1-laying-plans', 'm2-attack-by-stratagem', 'm3-weak-points-and-strong', 'm4-manoeuvring', 'm5-terrain']) s.wins[id] = { best: 700, difficulty: 'easy', turns: 6 };
    s.sheet.xp = 1500;
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.getByText('Missions won: 5 of 7.')).toBeVisible();
  await expect(page.locator('button.card[data-id="m7-the-nine-situations"]')).toBeDisabled();
  // The company is still camped at the first field, so mission six is a march away.
  await expect(page.getByText('The company is camped at Greywater Ford. Days on the road: 0.')).toBeVisible();
  await page.locator('button.card[data-id="m6-the-use-of-spies"]').click();
  await expect(page.getByRole('heading', { name: 'The march' })).toBeVisible();
  await expect(page.getByText('From Greywater Ford to The Whispering Court: 56 leagues.')).toBeVisible();
  await expect(page.getByText('On foot: 7 days.')).toBeVisible();
  await expect(page.locator('button[data-how="portal"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'March, 7 days' }).click();
  await expect(page.getByRole('heading', { name: 'The Whispering Court' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1')!).slots[0].travel)).toEqual({ at: 'm6-the-use-of-spies', days: 7, visited: ['m1-laying-plans', 'm6-the-use-of-spies'] });
  // The Chronicler asks a question first. The battle waits for an answer.
  await expect(page.getByRole('button', { name: 'Take command' })).toBeDisabled();
  await page.locator('button[data-action="choice-pick"][data-id="wine"]').click();
  await page.getByRole('button', { name: 'Take command' }).click();

  await expect(page.getByText('3 of 3 tokens left.')).toBeVisible();
  const spy = page.locator('button[data-action="spy-arm"]');
  await expect(spy).toHaveAttribute('aria-pressed', 'false');
  await spy.click();
  await expect(spy).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Tap an enemy you can see/)).toBeVisible();
  // The dispatch lists what must be done and what is optional.
  await expect(page.locator('.objective-list')).toContainText('Keep your hero standing.');
  expect(errors).toEqual([]);
});
