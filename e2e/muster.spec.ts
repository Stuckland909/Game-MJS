import { expect, test, type Page } from '@playwright/test';
import { begin, choose, muster } from './start';

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1') ?? 'null')?.slots?.[0] ?? null);

test('nothing is chosen for the commander or the family until the player picks', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // The title names no commander and stores nothing.
  await expect(page.getByRole('button', { name: /^Begin/ })).toBeVisible();
  expect(await saved(page)).toBeNull();

  await page.getByRole('button', { name: /^Begin/ }).click();
  await expect(page.getByRole('heading', { name: 'Who will you be?' })).toBeVisible();
  // The screen opens on a ready choice the player can change. Nothing is stored until the player begins.
  await expect(page.locator('button[data-action="pick-look"][aria-pressed="true"]')).toHaveAttribute('data-id', 'mark');
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Begin as Mark');
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Human Wizard, Arcane path');
  expect(await saved(page)).toBeNull();

  // A name is plain text however it is typed.
  await page.locator('#pick-name').fill('<b>Mark</b>');
  await page.locator('button[data-action="pick-look"][data-id="paladin"]').click();
  await expect(page.locator('#pick-name')).not.toHaveValue(/[<>]/);
  await page.locator('#pick-name').fill('Mark');
  // A new class keeps the people and takes its first path. The stage and the button follow each choice.
  await expect(page.getByRole('heading', { name: 'Human Paladin' })).toBeVisible();
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Human Paladin, Protector path');
  await page.locator('button[data-action="pick-race"][data-id="dragonborn"]').click();
  await page.locator('button[data-action="pick-spec"][data-id="avenger"]').click();
  await expect(page.locator('button[data-action="pick-spec"][aria-pressed="true"]')).toHaveAttribute('data-id', 'avenger');
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Dragonborne Paladin, Avenger path');
  await page.locator('button[data-action="pick-go"]').click();

  // The commander is written as picked. The company is asked before any battle.
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  const hero = await saved(page);
  expect(hero.sheet).toMatchObject({ name: 'Mark', raceId: 'dragonborn', classId: 'paladin', look: 'paladin', path: 'avenger' });
  expect(hero.sheet.specId).toBeUndefined();
  expect(hero.callings).toBeUndefined();
  for (const who of ['justine', 'ethan', 'matt', 'becks', 'izzee', 'kenny']) await expect(page.locator(`#muster-${who}`)).toContainText('Has not chosen yet.');
  await expect(page.locator('.muster-head .picture img')).toHaveCount(0);
  const go = page.locator('button[data-action="muster-go"]');
  await expect(go).toBeDisabled();
  await expect(go).toHaveText('6 still to choose');

  // The first row is open already, with nothing pressed. Each tap is saved as it is made.
  const jus = page.locator('#muster-justine');
  await expect(jus.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await page.locator('[data-action="muster-race"][data-who="justine"][data-id="orc"]').click();
  await expect(jus).toContainText('Still to choose: a class, a specialisation.');
  expect((await saved(page)).callings).toBeUndefined();
  await page.locator('[data-action="muster-class"][data-who="justine"][data-id="druid"]').click();
  await expect(jus).toContainText('Orc Druid. Still to choose: a specialisation.');
  // A people and a class are saved, and Jus is still not ready to march.
  expect((await saved(page)).callings).toEqual({ justine: { raceId: 'orc', classId: 'druid' } });
  await expect(go).toHaveText('6 still to choose');
  await page.locator('[data-action="muster-spec"][data-who="justine"][data-id="grovekeeper"]').click();
  await expect(jus).toContainText('Orc Druid, Grovekeeper.');
  await expect(jus).toContainText('Stand Behind Me');
  await expect(go).toHaveText('5 still to choose');
  // A name to fight under and two traits, if wanted. A name is plain text however it is typed.
  await page.locator('#muster-name-justine').fill('<i>Thorna</i>');
  await expect(page.locator('#muster-name-justine')).toHaveValue('iThornai');
  await page.locator('#muster-name-justine').fill('Thorna');
  await page.locator('[data-action="muster-trait"][data-who="justine"][data-id="hardy"]').click();
  await expect(jus).toContainText('Pick one more trait');
  await page.locator('[data-action="muster-trait"][data-who="justine"][data-id="night-owl"]').click();
  expect((await saved(page)).callings).toEqual({ justine: { raceId: 'orc', classId: 'druid', specId: 'grovekeeper', name: 'Thorna', traits: ['hardy', 'night-owl'] } });
  await expect(jus).toContainText('Fights as Thorna.');
  // "Ready" opens the next one who has yet to choose.
  await page.locator('[data-action="muster-next"][data-id="justine"]').click();
  await expect(page.locator('[data-action="muster-race"][data-who="ethan"]').first()).toBeVisible();
  await muster(page, { ethan: 'rogue', matt: 'ally', becks: 'monk', izzee: 'witchdoctor', kenny: 'cleric' });

  // The first briefing: the company marches as chosen.
  await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
  await expect(page.locator('.party-line')).toContainText('Jus');
  await page.getByRole('button', { name: 'Take command' }).click();
  // On the field Jus goes by the name she chose.
  await expect(page.locator('body')).toContainText('Thorna');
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
  await page.locator('.mg-tile[data-action="muster"]').click();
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
  await page.locator('.mg-tile[data-action="muster"]').click();
  await choose(page, 'kenny', 'kenny');
  await expect(page.locator('#muster-kenny')).toContainText('Forgeborn Titan, Bones.');
  expect((await saved(page)).callings.kenny).toEqual({ raceId: 'forgeborn', classId: 'titan', specId: 'bones' });
  await expect(page.locator('button[data-action="muster-go"]')).toHaveText('Done');
});

test('a save from before callings is asked to choose before its next battle, and a forged calling is dropped', async ({ page }) => {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    raw.slots[0].callings = { justine: { raceId: 'orc', classId: 'druid', look: 'druid', specId: 'shifter' }, ethan: { raceId: 'elf', classId: 'ranger', look: 'jus' }, kenny: { raceId: 'human', classId: 'bard' }, maren: { raceId: 'orc', classId: 'druid' } };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Your company has yet to choose' })).toBeVisible();
  // A mission opens the company screen first, with only the five who are left to choose.
  await page.locator('.mg-tile[data-action="campaign"]').click();
  await page.locator('button[data-action="mission"]').first().click();
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  await expect(page.locator('button[data-action="muster-go"]')).toHaveText('5 still to choose');
  await expect(page.locator('#muster-justine')).toContainText('Orc Druid, Shifter.');
  // Ety chose a figure before specialisations were asked for: the figure stands and only the specialisation is wanted.
  await expect(page.locator('#muster-ethan')).toContainText('Elf Ranger. Still to choose: a specialisation.');
  await page.locator('[data-action="muster-spec"][data-who="ethan"]').first().click();
  await expect(page.locator('button[data-action="muster-go"]')).toHaveText('4 still to choose');
  await muster(page, { matt: 'ally', becks: 'becks', izzee: 'izzee', kenny: 'cleric' });
  await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
});
