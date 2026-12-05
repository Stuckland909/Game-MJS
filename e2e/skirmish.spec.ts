import { expect, test } from '@playwright/test';

test('a skirmish is a fresh field that saves, resumes, scores and shares like a mission', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();

  await page.getByRole('button', { name: /^Skirmish/ }).click();
  await expect(page.getByText('Dispatch. Skirmish: Uncharted Ground')).toBeVisible();
  const title = (await page.locator('h1').first().textContent()) ?? '';
  expect(title).toMatch(/^The (Raid|Camp) at [A-Z][a-z]+$/);
  await expect(page.locator('.quote')).toBeVisible();

  // Take command, seal a turn, then reload. The battle is still there, on the same ground.
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('svg.board')).toBeVisible();
  expect(await page.locator('svg.board [data-hex]').count()).toBe(63);
  await page.locator('button[data-action="seal"]').click();
  await page.locator('button[data-action="close-report"]').click();
  await page.reload();
  await page.locator('button[data-action="continue"]').click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.locator('.turn')).toContainText('Turn 2 of 16');
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const hex = await page.locator('svg.board [data-hex]').first().boundingBox();
  expect(hex!.width).toBeGreaterThanOrEqual(44);

  // Let the bot finish it turn by turn.
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot: () => void } }).__mg.sealWithBot());
    await page.locator('button[data-action="close-report"]').click();
    if (await page.getByRole('heading', { name: /^(Victory|Defeat)$/ }).count()) break;
  }
  await expect(page.getByText('Debrief. Skirmish: Uncharted Ground')).toBeVisible();
  await expect(page.getByRole('button', { name: 'A new skirmish' })).toBeVisible();

  if (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) {
    // A skirmish score is shared and confirmed like any other: the code names the seed and the level, and the field is rebuilt from them.
    await page.getByRole('button', { name: 'Share this score' }).click();
    const code = await page.locator('#post-code').inputValue();
    await page.evaluate(() => localStorage.removeItem('mg.scores.v2'));
    await page.locator('#post-in').fill(code);
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await expect(page.getByText(/^Confirmed\. .* The score is on the board\.$/)).toBeVisible();
    await page.getByRole('button', { name: 'Hall of Commanders' }).click();
    await expect(page.locator('.panel', { hasText: 'Skirmishes' }).locator('.hall-table tr')).toHaveCount(1);
  } else {
    await page.getByRole('button', { name: 'A new skirmish' }).click();
    await expect(page.getByText('Dispatch. Skirmish: Uncharted Ground')).toBeVisible();
  }
  expect(errors).toEqual([]);
});
