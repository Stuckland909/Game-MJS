import { expect, test, type Page } from '@playwright/test';
import { begin, muster } from './start';

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1') ?? 'null')?.slots?.[0] ?? null);

test('nothing is chosen for the commander or the family until the player picks', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // The title names no commander and stores nothing.
  await expect(page.getByRole('button', { name: /Begin: choose who you will be/ })).toBeVisible();
  expect(await saved(page)).toBeNull();

  await page.getByRole('button', { name: /Begin: choose who you will be/ }).click();
  await expect(page.getByRole('heading', { name: 'Who will you be?' })).toBeVisible();
  // No figure is picked for the player, and the game will not begin without one.
  await expect(page.locator('button[data-action="pick-look"][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('button[data-action="pick-go"]')).toBeDisabled();
  expect(await saved(page)).toBeNull();

  // A name is plain text however it is typed.
  await page.locator('#pick-name').fill('<b>Mark</b>');
  await page.locator('button[data-action="pick-look"][data-id="paladin"]').click();
  await expect(page.locator('#pick-name')).not.toHaveValue(/[<>]/);
  await page.locator('#pick-name').fill('Mark');
  await expect(page.locator('button[data-action="pick-go"]')).toHaveText('Begin as a Dragonborn Paladin');
  await page.locator('button[data-action="pick-go"]').click();

  // The commander is written as picked. The company is asked before any battle.
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  const hero = await saved(page);
  expect(hero.sheet).toMatchObject({ name: 'Mark', raceId: 'dragonborn', classId: 'paladin', look: 'paladin' });
  expect(hero.callings).toBeUndefined();
  for (const who of ['justine', 'ethan', 'kenny', 'becks', 'izzee']) await expect(page.locator(`#muster-${who}`)).toContainText('Has not chosen yet.');
  await expect(page.locator('.muster-head .picture img')).toHaveCount(0);
  const go = page.locator('button[data-action="muster-go"]');
  await expect(go).toBeDisabled();
  await expect(go).toHaveText('5 still to choose');

  // Each pick is saved as it is made, and the row shows what was picked and the gift that is kept.
  // The first row is open already: ten taps take a new player from the title to the first sealed order.
  await page.locator('[data-action="muster-pick"][data-who="justine"][data-id="druid"]').click();
  await expect(page.locator('#muster-justine')).toContainText('Orc Druid');
  await expect(page.locator('#muster-justine')).toContainText('Stand Behind Me');
  await expect(go).toHaveText('4 still to choose');
  expect((await saved(page)).callings).toEqual({ justine: { raceId: 'orc', classId: 'druid', look: 'druid' } });
  // The next one who has yet to choose is opened without a tap.
  await expect(page.locator('[data-action="muster-pick"][data-who="ethan"]').first()).toBeVisible();
  await muster(page, { ethan: 'rogue', kenny: 'cleric', becks: 'monk', izzee: 'witchdoctor' });

  // The first briefing: the company marches as chosen.
  await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
  await expect(page.locator('.party-line')).toContainText('Jus');
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();
  // Jus fights as a druid and keeps her own gift.
  await page.locator('g.unit[data-unit="p1"]').first().click({ force: true });
  await expect(page.locator('button[data-action="select-ability"][data-id="justine-stand-behind-me"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('callings hold through a battle and change between battles', async ({ page }) => {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();

  // With a battle in hand the company screen shows the callings and offers no change.
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Your company', exact: true }).click();
  await expect(page.getByText('A battle is in hand. Callings can change once it is over.')).toBeVisible();
  await expect(page.locator('[data-action="muster-open"]')).toHaveCount(0);
  await page.locator('button[data-action="muster-go"]').click();

  // The battle is given up. Now a calling can change, and the change is saved.
  await page.getByRole('button', { name: /Continue battle/ }).click();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    delete raw.slots[0].battle;
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Your company', exact: true }).click();
  await page.locator('[data-action="muster-open"][data-id="kenny"]').click();
  await page.locator('[data-action="muster-pick"][data-who="kenny"][data-id="kenny"]').click();
  await expect(page.locator('#muster-kenny')).toContainText('Forgeborn Titan');
  expect((await saved(page)).callings.kenny).toEqual({ raceId: 'forgeborn', classId: 'titan', look: 'kenny' });
  await expect(page.locator('button[data-action="muster-go"]')).toHaveText('Done');
});

test('a save from before callings is asked to choose before its next battle, and a forged calling is dropped', async ({ page }) => {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    raw.slots[0].callings = { justine: { raceId: 'orc', classId: 'druid', look: 'druid' }, kenny: { raceId: 'human', classId: 'bard' }, maren: { raceId: 'orc', classId: 'druid' } };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Your company has yet to choose' })).toBeVisible();
  // A mission opens the company screen first, with only the four who are left to choose.
  await page.locator('button[data-action="mission"]').first().click();
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  await expect(page.locator('button[data-action="muster-go"]')).toHaveText('4 still to choose');
  await expect(page.locator('#muster-justine')).toContainText('Orc Druid');
  await muster(page, { ethan: 'jus', kenny: 'cleric', becks: 'becks', izzee: 'izzee' });
  await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
});
