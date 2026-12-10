import { expect, test } from '@playwright/test';
import { begin, more } from './start';

test('a dungeon links its rooms: the party goes on as the last room left it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1')!).slots[0].dungeon);

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();

  // A level 1 commander may look and may not enter.
  await more(page, 'dungeons');
  await expect(page.getByRole('heading', { name: 'Dungeons', exact: true })).toBeVisible();
  await expect(page.locator('.dungeon-card')).toHaveCount(3);
  // Each dungeon shows the painting of its own place.
  await expect(page.locator('.dungeon-card img.dungeon-art')).toHaveCount(3);
  await expect(page.locator('.dungeon-card img.dungeon-art').first()).toHaveAttribute('alt', /^The Drowned Cellars: brick vaults/);
  await expect(page.locator('button[data-action="dungeon-enter"][data-id="drowned-cellars"]')).toBeDisabled();
  await expect(page.locator('button[data-action="dungeon-enter"][data-id="drowned-cellars"]')).toHaveText('Needs level 5');

  // At level 5 the first dungeon opens. Entering starts a delve, and leaving the briefing keeps it.
  await page.evaluate(() => (window as unknown as { __mg: { grantXp: (n: number) => void } }).__mg.grantXp(400));
  await page.locator('button[data-action="dungeon-enter"][data-id="drowned-cellars"]').click();
  await expect(page.getByText('Dispatch. The Drowned Cellars, room 1 of 4')).toBeVisible();
  await expect(page.locator('.dispatch-art.place-art')).toHaveAttribute('src', /place-drowned-cellars/);
  await expect(page.getByRole('heading', { name: 'The Quay Stair' })).toBeVisible();
  await expect(page.getByText('Nothing heals between rooms.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Simulate', exact: true })).toHaveCount(0);
  await page.locator('button[data-action="dungeons"]').click();
  await expect(page.getByRole('heading', { name: 'A delve in progress: The Drowned Cellars' })).toBeVisible();
  await expect(page.locator('button[data-action="dungeon-enter"][data-id="drowned-cellars"]')).toBeDisabled();

  // Abandoning asks once.
  await page.getByRole('button', { name: 'Abandon the delve' }).click();
  await page.getByRole('button', { name: 'No, keep it' }).click();
  expect(await stored()).toBeTruthy();
  await page.getByRole('button', { name: 'Abandon the delve' }).click();
  await page.getByRole('button', { name: 'Yes, abandon the delve' }).click();
  expect(await stored()).toBeUndefined();

  // A fresh delve on easy, fought by the bot.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    raw.slots[raw.active].dungeon = { id: 'drowned-cellars', seed: 4242, level: 5, difficulty: 'easy', room: 0, hp: [], scores: [] };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await more(page, 'dungeons');
  await page.getByRole('button', { name: 'Go on' }).click();
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('svg.board')).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot: () => void } }).__mg.sealWithBot());
    await page.locator('button[data-action="close-report"]').click();
    if (await page.getByRole('heading', { name: /^(Victory|Defeat)$/ }).count()) break;
  }
  await expect(page.getByText('Debrief. The Drowned Cellars, room 1 of 4')).toBeVisible();
  // A room earns no title and offers no second try.
  await expect(page.getByText('Title earned:')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Fight it again' })).toHaveCount(0);

  if (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) {
    await expect(page.getByText('Room 1 of 4 is cleared.')).toBeVisible();
    const run = await stored();
    expect(run.room).toBe(1);
    expect(run.hp).toHaveLength(4);
    expect(run.party).toHaveLength(3);
    expect(run.scores).toHaveLength(1);
    expect((run.hp as number[])[0]).toBeGreaterThan(0);

    // The next room takes the company as it stands, and the battle survives a reload.
    await page.getByRole('button', { name: 'Go deeper: room 2 of 4' }).click();
    await expect(page.getByText('Dispatch. The Drowned Cellars, room 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The company as it stands' })).toBeVisible();
    await page.getByRole('button', { name: 'Take command' }).click();
    await page.locator('button[data-action="seal"]').click();
    await page.locator('button[data-action="close-report"]').click();
    await page.reload();
    await page.locator('button[data-action="continue"]').click();
    await expect(page.locator('.turn')).toContainText('Turn 2 of 14');
    expect((await stored()).room).toBe(1);
  } else {
    await expect(page.getByText('The delve is over.')).toBeVisible();
    expect(await stored()).toBeUndefined();
  }
  expect(errors).toEqual([]);
});
