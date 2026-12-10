import { expect, test, type Page } from '@playwright/test';

const watch = (page: Page, errors: string[]): void => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};
const e2e = (url: string): string => url.replace('/#', '/?e2e#');
const noSideScroll = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const saved = (page: Page): Promise<{ active: number; who: (string | null)[] }> =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mg.slots.v1') ?? '{}') as { active: number; slots: ({ sheet: Record<string, string | number> } | null)[] };
    return { active: s.active, who: s.slots.map((x) => (x ? [x.sheet['name'], x.sheet['raceId'], x.sheet['classId'], x.sheet['path'], x.sheet['gender'], x.sheet['look'], x.sheet['xp']].join(' ') : null)) };
  });

/** A device with no save opens the warband picker and takes the Ally's seat. */
async function toAllySeat(page: Page): Promise<void> {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: /^Warband/ }).click();
  await page.locator('.mg-seat[data-id="cast:ally"]').click();
}

test('Matteus is kept as a saved commander from the seat he starts in, and his progress goes with him', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  watch(page, errors);

  // The seat as it starts: the Ally, seen as Matteus. One button keeps him.
  await toAllySeat(page);
  await expect(page.locator('.mg-who-card')).toContainText('Dark Elf Warlock, Desolation path');
  const keep = page.locator('[data-action="band-keep"]');
  await expect(keep).toHaveText('Keep Matteus as a saved commander');
  expect((await keep.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('.mg-who-keep-note')).toHaveCSS('font-size', '16px');
  expect(await noSideScroll(page)).toBe(true);
  await keep.click();

  // He is saved on the device, in the first free slot, and sits in the seat as himself.
  expect(await saved(page)).toEqual({ active: 0, who: ['Matteus dark-elf warlock desolation m matteus 0', null, null] });
  const seat = page.locator('.mg-seat[data-id="cast:ally"]');
  await expect(seat).toHaveAttribute('aria-pressed', 'true');
  await expect(seat).toContainText('Matteus');
  await expect(seat.locator('img')).toHaveAttribute('src', /matteus/);
  await expect(page.locator('.mg-who-card')).toContainText('Matteus');
  await expect(page.locator('.mg-who-card')).toContainText('Dark Elf Warlock, level 1. Your saved commander.');
  await expect(page.locator('[data-action="band-keep"]')).toHaveCount(0);
  await expect(page.locator('.mg-dock [data-action="band-go"]')).toContainText('Make the invite as Matteus');
  expect(await noSideScroll(page)).toBe(true);


  // On his own sheet he wears his painting, and in his own company the Ally's seat stays home.
  await page.goto('/?e2e');
  await page.getByRole('button', { name: /^Your sheet/ }).click();
  await expect(page.locator('img[src*="matteus"]').first()).toBeVisible();
  await expect(page.getByText('Dark Elf Warlock. Declared path: Desolation')).toBeVisible();
  await page.goto('/?e2e');
  await page.getByRole('button', { name: /^Your company/ }).click();
  await expect(page.getByText('This seat stays home while Matteus commands')).toBeVisible();
  await page.goto('/?e2e');
  await page.locator('[data-action="mission"]').first().click();
  await page.getByRole('button', { name: 'Change party' }).click();
  await expect(page.locator('[data-action="party-toggle"]')).toHaveCount(6);
  await expect(page.locator('[data-action="party-toggle"][data-id="ally"]')).toHaveCount(0);

  // Back at the picker he still holds the seat he is.
  await page.goto('/?e2e');
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: /^Warband/ }).click();
  await expect(page.locator('.mg-seat[data-id="cast:ally"]')).toHaveAttribute('aria-pressed', 'true');
  // Experience earned anywhere shows in the seat: the level is his own, not the mission's.
  await page.evaluate(() => (window as unknown as { __mg: { grantXp: (n: number) => void } }).__mg.grantXp(450));
  await expect(page.locator('.mg-who-card')).toContainText('Dark Elf Warlock, level 5. Your saved commander.');
  await page.getByRole('button', { name: '2 players' }).click();
  // Two players bring a companion each. The Ally, seen as Matteus, cannot come along beside him.
  await expect(page.locator('button[data-action="band-mate"][data-id="ally"]')).toBeDisabled();
  await page.locator('button[data-action="band-mate"]', { hasText: /^Ety / }).click();
  await page.locator('.mg-dock [data-action="band-go"]').click();
  await expect(page.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  await expect(page.locator('.band-seats li', { hasText: 'Matteus' })).toContainText('(you)');

  expect(await noSideScroll(page)).toBe(true);
  expect(errors).toEqual([]);
});

test('there is one Matteus at a table: his seat shuts for the next player, and a second press makes no second save', async ({ browser }) => {
  const errors: string[] = [];
  const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const a = await ctxA.newPage();
  const b = await ctxB.newPage();
  watch(a, errors);
  watch(b, errors);

  // The host keeps Matteus and calls a warband of three.
  await toAllySeat(a);
  await a.locator('[data-action="band-keep"]').click();
  await a.getByRole('button', { name: '3 players' }).click();
  await a.locator('button[data-action="band-mate"]', { hasText: /^Ety / }).click();
  await a.locator('.mg-dock [data-action="band-go"]').click();
  await expect(a.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  const invite = await a.locator('#post-link').inputValue();

  // The next player cannot sit as the Ally while the Ally would be seen as Matteus.
  await b.goto(e2e(invite));
  await expect(b.getByRole('heading', { name: 'Matteus calls you to the warband' })).toBeVisible();
  await expect(b.locator('.mg-seat[data-id="cast:ally"]')).toBeDisabled();
  await expect(b.locator('.mg-seat[data-id="cast:ally"]')).toContainText('Taken');
  await b.locator('.mg-seat[data-id="cast:kenny"]').click();
  await b.locator('.mg-dock [data-action="band-go"]').click();
  await expect(b.getByRole('heading', { name: 'The warband musters' })).toBeVisible();

  // Back at the picker with another commander in hand, the button brings the saved Matteus forward. No second one is made.
  await a.goto('/?e2e');
  await a.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mg.slots.v1') ?? '{}') as { active: number; slots: ({ sheet: Record<string, unknown> } | null)[] };
    const first = s.slots[0]!;
    const { look: _look, ...sheet } = first.sheet;
    s.slots[1] = { ...first, sheet: { ...sheet, name: 'Mark' } };
    s.active = 1;
    localStorage.setItem('mg.slots.v1', JSON.stringify(s));
  });
  const before = await saved(a);
  expect(before.who.filter((x) => x?.startsWith('Matteus ')).length).toBe(1);
  await a.goto('/?e2e');
  await a.getByRole('button', { name: /^Play together/ }).click();
  await a.getByRole('button', { name: /^Warband/ }).click();
  const fresh = a.getByRole('button', { name: 'Start a new warband game' });
  if (await fresh.count()) await fresh.first().click();
  await a.locator('.mg-seat[data-id="cast:ally"]').click();
  await expect(a.locator('[data-action="band-keep"]')).toHaveText('Play as your saved Matteus');
  await a.locator('[data-action="band-keep"]').click();
  await expect(a.locator('.mg-who-card')).toContainText('Your saved commander.');
  const after = await saved(a);
  expect(after.who.filter((x) => x?.startsWith('Matteus ')).length).toBe(1);
  expect(after.who[after.active]).toMatch(/^Matteus /);
  expect(errors).toEqual([]);
  await ctxA.close();
  await ctxB.close();
});
