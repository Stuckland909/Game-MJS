import { expect, test } from '@playwright/test';

type Hook = { __mg: { become: (c: string, l: number, s?: string) => void; sealWithBot: () => void } };
const ONE = ['m1-laying-plans', 'm2-attack-by-stratagem', 'm3-weak-points-and-strong', 'm4-manoeuvring', 'm5-terrain', 'm6-the-use-of-spies', 'm7-the-nine-situations'];
const TWO = ['m8-waging-war', 'm9-tactical-dispositions', 'm10-energy', 'm11-variation-of-tactics', 'm12-the-army-on-the-march'];

test('the second book opens after the seventh lesson, on its own map, and ends in fire', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const win = (ids: string[], at: string): Promise<void> =>
    page.evaluate(
      ([list, here]) => {
        const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
        const s = raw.slots[raw.active];
        for (const id of list as string[]) s.wins[id] = { best: 700, difficulty: 'easy', turns: 6 };
        s.travel = { at: here, days: 30, visited: Object.keys(s.wins) };
        localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
      },
      [ids, at] as const,
    );

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();
  await page.locator('button[data-action="difficulty"][data-value="easy"]').click();

  // A new commander is told the second book exists and sees none of it on the map.
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.getByRole('heading', { name: 'Book Two: The Reckoning' })).toBeVisible();
  await expect(page.getByText('It opens when the seven lessons are won.')).toBeVisible();
  await expect(page.locator('.campaign-map')).toHaveCount(1);
  await expect(page.locator('.pin')).toHaveCount(7);
  await expect(page.locator('button.card[data-id="m8-waging-war"]')).toBeDisabled();

  // Seven wins open it. The letter still belongs to the first book.
  await page.evaluate(() => (window as unknown as Hook).__mg.become('wizard', 20));
  await win(ONE, ONE[6]!);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Your letter from/ })).toBeVisible();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await expect(page.getByText('Missions won: 7 of 7.')).toBeVisible();
  await expect(page.getByText('Missions won: 0 of 6.')).toBeVisible();
  await expect(page.locator('.campaign-map')).toHaveCount(2);
  await expect(page.locator('.campaign-map').nth(1).locator('.pin')).toHaveCount(6);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });

  // The road to the first of the six, and the Chronicler's word on why there is a second book.
  await page.locator('button.card[data-id="m8-waging-war"]').click();
  await expect(page.getByText('From Greywater Mouth to Tithe Road: 24 leagues.')).toBeVisible();
  await page.locator('button[data-action="march-go"][data-how="road"]').click();
  await expect(page.getByRole('heading', { name: 'The Long Bill' })).toBeVisible();
  await expect(page.getByText('Chapter II: Waging War')).toBeVisible();
  await expect(page.getByText('I had thought we were finished, Mark.')).toBeVisible();
  await expect(page.locator('.quote')).toContainText('let your great object be victory, not lengthy campaigns');
  await page.locator('button[data-action="title"]').last().click();

  // The last of the six: the wood burns at the end of turn 3.
  await win(TWO, 'm13-the-attack-by-fire');
  await page.reload();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await page.locator('button.card[data-id="m13-the-attack-by-fire"]').click();
  await expect(page.getByRole('heading', { name: 'Fire in the Ledgers' })).toBeVisible();
  await page.locator('button[data-action="choice-pick"][data-id="wet"]').click();
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.getByText('Every wood and thicket burns at the end of turn 3.')).toBeVisible();
  const wooded = page.locator('svg.board [data-hex][aria-label$=" forest"], svg.board [data-hex][aria-label$=" brush"]');
  expect(await wooded.count()).toBeGreaterThan(10);
  let lit = false;
  let warned = false;
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => (window as unknown as Hook).__mg.sealWithBot());
    if (await page.getByText('The wind is turning toward the trees.').count()) warned = true;
    if (await page.getByText('The woods are alight.').count()) lit = true;
    await page.locator('button[data-action="close-report"]').click();
  }
  expect(warned).toBe(true);
  expect(lit).toBe(true);
  await expect(wooded).toHaveCount(0);
  await expect(page.getByText('Every wood and thicket burns')).toHaveCount(0);

  for (let i = 0; i < 20; i++) {
    if (await page.getByRole('heading', { name: /^(Victory|Defeat)$/ }).count()) break;
    await page.evaluate(() => (window as unknown as Hook).__mg.sealWithBot());
    await page.locator('button[data-action="close-report"]').click();
  }
  if (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) {
    await expect(page.getByText('That was the last page I had, Mark.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open the letter' })).toHaveCount(0);
    await expect(page.locator('.dispatch')).toContainText('Mark the Firebrand');
  }
  expect(errors).toEqual([]);
});
