import { expect, test } from '@playwright/test';

test('a clash can be fought through the commander\'s eyes, one choice a turn, and left at any time', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.getByRole('button', { name: 'Take command' }).click();

  // No enemy is within reach on turn 1, so the offer is a line of text, not a button.
  const offer = page.locator('button[data-action="clash-open"]');
  await expect(offer).toHaveCount(0);
  await expect(page.locator('.clash-offer')).toContainText('First person');

  // The captains close with the enemy.
  for (let i = 0; i < 12 && !(await offer.count()); i++) {
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot(): void } }).__mg.sealWithBot());
    const close = page.locator('button[data-action="close-report"]');
    if (await close.count()) await close.click();
  }
  await expect(offer).toHaveCount(1);
  const turnText = (): Promise<string> => page.locator('.turn').first().innerText();
  const turn = Number(/Turn (\d+)/.exec(await turnText())![1]);

  // The scene: the enemy in front, its HP, and the commander's choices. No clock runs.
  await offer.click();
  await expect(page.getByRole('heading', { name: "Through the commander's eyes" })).toBeVisible();
  await expect(page.locator('svg.clash-scene')).toHaveAttribute('aria-label', /Enemy .+ HP\./);
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible();
  await expect(page.getByText('Each choice is one turn. Take as long as you like.')).toBeVisible();
  const choices = page.locator('button.clash-choice:not([disabled])');
  expect(await choices.count()).toBeGreaterThan(1);
  await page.waitForTimeout(600);
  expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn);

  // One choice is one turn. The exchange is told in words, and the rest of the report is there to read.
  await choices.first().click();
  await expect(page.getByRole('heading', { name: 'The last exchange' })).toBeVisible();
  await expect(page.locator('.clash-log li').first()).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toHaveCount(0);
  if (!(await page.getByRole('heading', { name: 'The battle is decided' }).count())) {
    expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn + 1);
    await page.locator('.clash-report summary').click();
    await expect(page.locator('.clash-report ol li').first()).toBeVisible();
  }

  // Stepping back returns to the board, with the battle where the clash left it.
  await page.locator('button[data-action="clash-leave"]').click();
  if (await page.locator('button[data-action="close-report"]').count()) await page.locator('button[data-action="close-report"]').click();
  if (!(await page.getByRole('heading', { name: /Victory|Defeat/ }).count())) {
    await expect(page.locator('button[data-action="seal"]')).toBeVisible();
    // The clash is a view, not a state: a reload resumes the same turn on the board.
    await page.reload();
    await page.locator('button[data-action="continue"]').click();
    expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn + 1);
  }
  expect(errors).toEqual([]);
});
