import { expect, test, type Page } from '@playwright/test';
import { begin, choose, muster } from './start';

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1') ?? 'null')?.slots?.[0] ?? null);

test('the commander is stored when the player begins, and the company starts ready and can be changed', async ({ page }) => {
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
  await expect(page.locator('button[data-action="pick-next"]')).toContainText('Human Wizard');
  // The second step holds the path and the name.
  await page.locator('[data-action="pick-next"]').click();
  await expect(page.getByRole('heading', { name: 'Path and name' })).toBeVisible();
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Begin as Mark');
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Human Wizard, Arcane path');
  expect(await saved(page)).toBeNull();

  // A name is plain text however it is typed.
  await page.locator('#pick-name').fill('<b>Mark</b>');
  await page.locator('[data-action="pick-back"]').click();
  await page.locator('button[data-action="pick-look"][data-id="paladin"]').click();
  await page.locator('[data-action="pick-next"]').click();
  await expect(page.locator('#pick-name')).not.toHaveValue(/[<>]/);
  await page.locator('#pick-name').fill('Mark');
  // A new class keeps the people and takes its first path. The stage and the button follow each choice.
  await expect(page.getByRole('heading', { name: 'Human Paladin' })).toBeVisible();
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Human Paladin, Protector path');
  await page.locator('[data-action="pick-back"]').click();
  await page.locator('button[data-action="pick-race"][data-id="dragonblood"]').click();
  await page.locator('[data-action="pick-next"]').click();
  await page.locator('button[data-action="pick-spec"][data-id="avenger"]').click();
  await expect(page.locator('button[data-action="pick-spec"][aria-pressed="true"]')).toHaveAttribute('data-id', 'avenger');
  await expect(page.locator('button[data-action="pick-go"]')).toContainText('Dragonblood Paladin, Avenger path');
  await page.locator('button[data-action="pick-go"]').click();

  // The commander is written as picked. The company stands ready on its starters, and nothing is stored for them yet.
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  const hero = await saved(page);
  expect(hero.sheet).toMatchObject({ name: 'Mark', raceId: 'dragonblood', classId: 'paladin', look: 'paladin', path: 'avenger' });
  expect(hero.sheet.specId).toBeUndefined();
  expect(hero.callings).toBeUndefined();
  await expect(page.locator('.mg-company-card')).toHaveCount(6);
  await expect(page.locator('#muster-justine')).toContainText('Elf Ranger');
  await expect(page.locator('#muster-justine')).toContainText('Scout path');
  await expect(page.locator('#muster-becks')).toContainText('Human Berserker');
  await expect(page.locator('.mg-company-fixed')).toContainText('Basher');
  await expect(page.locator('.mg-company-fixed')).toContainText('Gnome Cleric, War Chaplain.');
  const go = page.locator('.mg-company > .mg-dock .mg-btn--primary');
  await expect(go).toBeEnabled();
  await expect(go).toContainText('March');
  await expect(go).toContainText('Mission 1');

  // A tap on a card opens the editor sheet on what the person is now. Each tap is saved as it is made.
  const jus = page.locator('#muster-justine');
  await jus.click();
  const sheet = page.getByRole('dialog', { name: 'Change Jus' });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-action="muster-race"][aria-pressed="true"]')).toHaveAttribute('data-id', 'elf');
  await expect(sheet.locator('[data-action="muster-class"][aria-pressed="true"]')).toHaveAttribute('data-id', 'ranger');
  await expect(sheet.locator('[data-action="muster-starter"]')).toBeDisabled();
  await page.locator('[data-action="muster-race"][data-who="justine"][data-id="orc"]').click();
  expect((await saved(page)).callings.justine).toEqual({ raceId: 'orc', classId: 'ranger', specId: 'scout' });
  // A new class keeps the people and takes the first path of the class.
  await page.locator('[data-action="muster-class"][data-who="justine"][data-id="druid"]').click();
  await expect(sheet).toContainText('Orc Druid.');
  expect((await saved(page)).callings.justine).toMatchObject({ raceId: 'orc', classId: 'druid' });
  expect((await saved(page)).callings.justine.specId).toBeTruthy();
  await page.locator('[data-action="muster-spec"][data-who="justine"][data-id="grovekeeper"]').click();
  await expect(sheet.locator('[data-action="muster-spec"][aria-pressed="true"]')).toHaveAttribute('data-id', 'grovekeeper');
  await expect(sheet).toContainText('Whatever Jus becomes, Jus keeps Stand Behind Me.');
  // The level switch changes the picture only.
  await page.locator('[data-action="muster-tier"][data-id="t3"]').click();
  await expect(page.locator('[data-action="muster-tier"][data-id="t3"]')).toHaveAttribute('aria-pressed', 'true');
  // A name to fight under and two traits, if wanted. A name is plain text however it is typed.
  await page.locator('#muster-name-justine').fill('<i>Thorna</i>');
  await expect(page.locator('#muster-name-justine')).toHaveValue('iThornai');
  await page.locator('#muster-name-justine').fill('Thorna');
  await page.locator('[data-action="muster-trait"][data-who="justine"][data-id="hardy"]').click();
  await expect(sheet).toContainText('Pick one more trait');
  await page.locator('[data-action="muster-trait"][data-who="justine"][data-id="night-owl"]').click();
  expect((await saved(page)).callings.justine).toEqual({ raceId: 'orc', classId: 'druid', specId: 'grovekeeper', name: 'Thorna', traits: ['hardy', 'night-owl'] });
  await expect(sheet.locator('[data-action="muster-starter"]')).toBeEnabled();
  await sheet.locator('.mg-dock [data-action="muster-close"]').click();
  await expect(sheet).toHaveCount(0);
  await expect(jus).toContainText('Orc Druid');
  await expect(jus).toContainText('Grovekeeper path. As Thorna');

  // Jus sent her own words, and they head her sheet. One who sent none has no such block.
  await page.locator('#muster-justine').click();
  const words = page.locator('.mg-company-sheet .mg-message');
  await expect(words).toContainText('A message from Jus');
  await expect(words.locator('blockquote')).toHaveText('\u201cThe bards could write a thousand songs about our adventures, and they\u2019d still miss how much I love you\u201d');
  await page.locator('.mg-company-sheet .mg-dock [data-action="muster-close"]').click();

  // Back to starter undoes it all for one person.
  await page.locator('#muster-becks').click();
  await expect(page.locator('.mg-company-sheet .mg-message')).toHaveCount(0);
  await page.locator('[data-action="muster-class"][data-who="becks"][data-id="monk"]').click();
  await expect(page.locator('#muster-becks')).toContainText('Human Monk');
  await page.locator('[data-action="muster-starter"][data-who="becks"]').click();
  await expect(page.locator('#muster-becks')).toContainText('Human Berserker');
  expect((await saved(page)).callings.becks).toEqual({ raceId: 'human', classId: 'berserker', look: 'becks', specId: 'shieldbreaker' });
  await page.locator('.mg-company-sheet .mg-dock [data-action="muster-close"]').click();
  await muster(page, { ethan: 'rogue', ally: 'ally', becks: 'monk', izzee: 'witchdoctor', kenny: 'cleric' });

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

test('the selector shows every role a class offers through its paths', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  const pill = page.locator('.mg-board-stage .mg-stage-top .mg-tag').first();
  const noSideways = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  await page.locator('button[data-action="pick-look"][data-id="izzee"]').click();
  await expect(pill.locator('.mg-role')).toHaveText(['Healer', 'Damage', 'Tank']);
  await expect(pill).toHaveAttribute('aria-label', 'Roles: Healer, Damage or Tank');
  expect(await noSideways()).toBe(true);
  // The pill and the Painted tag never overlap.
  const boxes = await page.locator('.mg-board-stage .mg-stage-top > *').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })));
  const [a, b] = [boxes[0]!, boxes[1]!];
  expect(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t).toBe(true);
  // A higher level still offers every role: no path is chosen yet.
  await page.locator('[data-action="pick-tier"][data-id="t2"]').click();
  await expect(pill.locator('.mg-role')).toHaveText(['Healer', 'Damage', 'Tank']);

  await page.locator('button[data-action="pick-look"][data-id="mark"]').click();
  await expect(pill.locator('.mg-role')).toHaveText(['Damage']);
  await expect(pill).not.toHaveAttribute('aria-label', /.+/);
  expect(await noSideways()).toBe(true);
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
  for (const card of await page.locator('[data-action="muster-open"]').all()) await expect(card).toBeDisabled();
  await page.locator('.mg-company > .mg-dock .mg-btn--primary').click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();

  // The battle is given up. Now a calling can change, and the change is saved.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    delete raw.slots[0].battle;
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.locator('.mg-tile[data-action="muster"]').click();
  await choose(page, 'kenny', 'kenny');
  await expect(page.locator('#muster-kenny')).toContainText('Forgeborn Titan');
  await expect(page.locator('#muster-kenny')).toContainText('Bones path');
  expect((await saved(page)).callings.kenny).toEqual({ raceId: 'forgeborn', classId: 'titan', specId: 'bones' });
  // From the home screen the company's main button leads to the next mission.
  await expect(page.locator('.mg-company > .mg-dock .mg-btn--primary')).toContainText('Mission 1');
});

test('a save from before starters keeps its choices, and a calling that does not stand gives way to the starter', async ({ page }) => {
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
  // Nobody is locked out: the home screen offers the next mission, and the company stands ready.
  await expect(page.locator('.mg-commander .mg-btn--primary')).toContainText('Mission 1');
  await page.locator('.mg-tile[data-action="muster"]').click();
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  // A choice already made stands.
  await expect(page.locator('#muster-justine')).toContainText('Orc Druid');
  await expect(page.locator('#muster-justine')).toContainText('Shifter path');
  // Ety chose a figure before paths were asked for: the figure stands and takes the first path of the class.
  await expect(page.locator('#muster-ethan')).toContainText('Elf Ranger');
  await expect(page.locator('#muster-ethan')).toContainText('path');
  // A class the game does not have gives way to the starter, and one who never chose takes the starter too.
  await expect(page.locator('#muster-kenny')).toContainText('Forgeborn Titan');
  await expect(page.locator('#muster-ally')).toContainText('Dark Elf Warlock');
  await expect(page.locator('#muster-ally')).toContainText('Matteus');
  await page.locator('.mg-company > .mg-dock .mg-btn--primary').click();
  await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
});

test('a seat in shared play builds its commander on the same creator board, and the commander takes the seat', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="post"]').click();
  await page.locator('[data-action="band-new"]').click();
  await page.locator('[data-action="band-build"]').click();
  // The same board as a first run: peoples at the side, classes along the foot, one figure.
  await expect(page.getByRole('heading', { name: 'Who will you be?' })).toBeVisible();
  await expect(page.locator('.mg-board-people [data-action="pick-race"]')).toHaveCount(8);
  await expect(page.locator('.mg-class-rail [data-action="pick-look"]')).toHaveCount(15);
  // Back leads to the seat picker, and nothing is stored.
  await page.locator('.mg-select [data-action="pick-quit"]').click();
  await expect(page.locator('[data-action="band-build"]')).toBeVisible();
  expect(await saved(page)).toBeNull();
  await page.locator('[data-action="band-build"]').click();
  await page.locator('[data-action="pick-race"][data-id="orc"]').click();
  await page.locator('[data-action="pick-look"][data-id="becks"]').click();
  await page.locator('[data-action="pick-next"]').click();
  await page.locator('#pick-name').fill('Gorm');
  await page.locator('[data-action="pick-go"]').click();
  // The new commander is saved and sits in the seat. The company screen does not open.
  await expect(page.locator('[data-action="band-hero"][aria-pressed="true"]')).toContainText('Gorm');
  await expect(page.getByRole('heading', { name: 'Your company' })).toHaveCount(0);
  expect((await saved(page))?.sheet).toMatchObject({ name: 'Gorm', raceId: 'orc', classId: 'berserker' });
  expect(errors).toEqual([]);
});
