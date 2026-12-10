import { expect, test, type Page } from '@playwright/test';
import { begin } from './start';

/** Scrolls to every picture, then checks each one has loaded. Returns how many there were. */
async function loaded(page: Page, selector: string): Promise<number> {
  const imgs = page.locator(selector);
  const n = await imgs.count();
  for (let i = 0; i < n; i++) await imgs.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  for (let i = 0; i < n; i++) await expect.poll(() => imgs.nth(i).evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
  return n;
}

/** Every picture on the page carries a width, a height and alt text. */
async function wellFormed(page: Page): Promise<void> {
  const bad = await page.locator('.picture img, .mg-portrait img, .mg-stage img, .chron-art').evaluateAll((els) =>
    // A picture inside a named chip is decoration and carries an empty alt. Every other picture describes itself.
    els.filter((el) => (el.closest('.mg-pick, .mg-face') ? !el.hasAttribute('alt') : !el.getAttribute('alt')) || !el.getAttribute('width') || !el.getAttribute('height')).length,
  );
  expect(bad).toBe(0);
}

test('the painted cast shows on the title, in the creator and on the sheet, from this site alone', async ({ page, baseURL }) => {
  const errors: string[] = [];
  const foreign: string[] = [];
  const home = new URL(baseURL!).host;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.host !== home) foreign.push(r.url());
  });

  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // No one is chosen before the player picks, so the title shows no commander.
  await expect(page.locator('.mg-commander')).toHaveCount(0);
  // The pick screen offers every painted figure in full colour, and at least one for each of the fourteen classes.
  await page.locator('[data-action="quick-start"]').click();
  expect(await loaded(page, 'button[data-action="pick-look"] .mg-portrait img')).toBe(15);
  await expect(page.locator('button[data-action="pick-look"] .mg-portrait--sketch')).toHaveCount(0);
  await expect(page.locator('button[data-action="pick-look"][data-id="basher"]')).toHaveCount(0);
  // The stage shows one whole figure, at each of the three looks it grows through. A Human Wizard is painted, and so is a Dragonblood Paladin.
  const threeLooks = async (): Promise<void> => {
    for (const tier of ['t2', 't3', 't1']) {
      await page.locator(`[data-action="pick-tier"][data-id="${tier}"]`).click();
      await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', new RegExp(`-${tier}`));
      expect(await loaded(page, '.mg-board-stage img')).toBe(1);
    }
  };
  await threeLooks();
  await page.locator('button[data-action="pick-look"][data-id="paladin"]').click();
  await page.locator('button[data-action="pick-race"][data-id="dragonblood"]').click();
  await threeLooks();
  await expect(page.locator('.mg-board-stage.mg-stage--sketch')).toHaveCount(0);
  // An Orc Paladin has a painting of his own. No people shows as a sketch.
  await page.locator('button[data-action="pick-race"][data-id="orc"]').click();
  await expect(page.locator('.mg-board-stage.mg-stage--sketch')).toHaveCount(0);
  await expect(page.locator('.mg-face .mg-portrait--sketch')).toHaveCount(0);
  // No side but the front is painted yet, so the stage shows no arrows.
  await expect(page.locator('.mg-turn')).toHaveCount(0);
  await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', /orc-paladin-t1/);
  // The switch opens on the gender of the first painting on the stage. The Orc Paladin was painted first as a man.
  const man = page.locator('button[data-action="pick-gender"][data-id="m"]');
  const woman = page.locator('button[data-action="pick-gender"][data-id="f"]');
  await expect(man).toHaveAttribute('aria-pressed', 'true');
  await woman.click();
  await expect(woman).toHaveAttribute('aria-pressed', 'true');
  // Her painting arrived on 8 December, so the stage changes and no note says it is still to come.
  await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', /orc-paladin-f-t1/);
  await expect(page.locator('.mg-gender-note')).toHaveCount(0);
  await man.click();
  await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', /orc-paladin-t1/);
  await woman.click();
  // A Human Wizard is painted twice. The switch changes the figure on the stage, and the choice holds across peoples.
  await page.locator('button[data-action="pick-look"][data-id="mark"]').click();
  await page.locator('button[data-action="pick-race"][data-id="human"]').click();
  await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', /human-wizard-f-t1/);
  await expect(page.locator('.mg-gender-note')).toHaveCount(0);
  await man.click();
  await expect(page.locator('.mg-board-stage img')).toHaveAttribute('src', /mark-t1/);
  await wellFormed(page);

  await page.locator('[data-action="pick-next"]').click();
  await page.getByRole('button', { name: 'Build a commander step by step' }).click();
  await page.locator('#cr-name').fill('Mark');
  const next = page.locator('button[data-action="cr-next"]');
  await next.click();
  // The eight peoples, each with a tile of one height.
  expect(await loaded(page, 'button[data-action="cr-race"] .picture img')).toBe(8);
  const heights = await page.locator('button[data-action="cr-race"] .picture img').evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
  expect(heights.length).toBe(1);
  await wellFormed(page);

  await page.locator('button[data-action="cr-race"][data-id="orc"]').click();
  await next.click();
  // Fourteen classes, each as painted and in full colour. The chosen class shows its three tiers.
  await page.locator('button[data-action="cr-class"][data-id="druid"]').click();
  expect(await loaded(page, 'button[data-action="cr-class"] > .picture img')).toBe(15);
  await expect(page.locator('button[data-action="cr-class"] > .picture.sketch')).toHaveCount(0);
  const strip = page.locator('button[data-action="cr-class"][data-id="druid"] .tier-strip .picture');
  await expect(strip).toHaveCount(3);
  // An Orc Druid is painted, and so is an Orc Wizard: full colour, no sketches.
  await expect(page.locator('button[data-action="cr-class"][data-id="druid"] .tier-strip .picture.sketch')).toHaveCount(0);
  // A path declared here has its own look at levels 10 and 20, where one is painted for the people and class.
  await page.locator('button[data-action="cr-path"][data-id="shifter"]').click();
  const druidLooks = page.locator('button[data-action="cr-class"][data-id="druid"] .tier-strip .picture img');
  await expect(druidLooks.nth(0)).toHaveAttribute('src', /\/druid-t1/);
  await expect(druidLooks.nth(1)).toHaveAttribute('src', /druid-shifter-t2/);
  await expect(druidLooks.nth(2)).toHaveAttribute('src', /druid-shifter-t3/);
  await page.locator('button[data-action="cr-class"][data-id="wizard"]').click();
  await expect(page.locator('button[data-action="cr-class"][data-id="wizard"] .tier-strip .picture')).toHaveCount(3);
  await expect(page.locator('button[data-action="cr-class"][data-id="wizard"] .tier-strip .picture.sketch')).toHaveCount(0);
  await expect(page.locator('button[data-action="cr-class"][data-id="wizard"] .tier-strip .picture img').first()).toHaveAttribute('src', /orc-wizard-t1/);
  // The three tiers fit the card on any screen.
  const fits = await page.locator('button[data-action="cr-class"][data-id="wizard"]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);
  await wellFormed(page);

  expect(errors).toEqual([]);
  expect(foreign).toEqual([]);
});

test('the hero portrait changes at level 10 and at level 20', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  const look = async (level: number): Promise<string> => {
    await page.evaluate((l) => (window as unknown as { __mg: { become: (c: string, l: number, s?: string) => void } }).__mg.become('wizard', l, l >= 10 ? 'arcane' : undefined), level);
    await page.goto('/?e2e&art=on');
    await page.locator('button[data-action="sheet"]').last().click();
    const img = page.locator('.hero-art .picture img');
    await expect(img).toBeVisible();
    await expect(page.locator('.hero-art .picture.sketch')).toHaveCount(0);
    return (await img.getAttribute('alt')) ?? '';
  };
  expect(await look(9)).toMatch(/novice wizard/);
  expect(await look(10)).toMatch(/arcane wizard/);
  expect(await look(19)).toMatch(/arcane wizard/);
  expect(await look(20)).toMatch(/archmage/);
});

test('a path with a painting of its own shows it when picked, and on the sheet from level 10', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  await page.locator('[data-action="pick-next"]').click();
  const stage = page.locator('.mg-path-stage img');
  // Arcane is the path the class figure is painted in, so the figure stays at level 1.
  await expect(stage).toHaveAttribute('src', /mark-t1/);
  // Picking a path with its own look moves the view to level 10, where the path is taken up, and shows it.
  await page.locator('[data-action="pick-spec"][data-id="elemental"]').click();
  await expect(stage).toHaveAttribute('src', /wizard-elemental-t2/);
  await expect(page.locator('#pick-spec')).toContainText('The Elemental path has a look of its own from then on.');
  await expect(page.locator('.mg-path-level [data-action="pick-tier"][aria-pressed="true"]')).toHaveText('Level 10');
  // At level 1 the hero keeps the class painting.
  await page.locator('.mg-path-level [data-action="pick-tier"][data-id="t1"]').click();
  await expect(stage).toHaveAttribute('src', /mark-t1/);
  await page.locator('[data-action="pick-go"]').click();
  const sheet = async (level: number): Promise<string> => {
    await page.evaluate((l) => (window as unknown as { __mg: { become: (c: string, l: number, s?: string) => void } }).__mg.become('wizard', l, l >= 10 ? 'elemental' : undefined), level);
    await page.goto('/?e2e&art=on');
    await page.locator('button[data-action="sheet"]').last().click();
    const img = page.locator('.hero-art .picture img');
    await expect(img).toBeVisible();
    await expect(page.locator('.hero-art .picture.sketch')).toHaveCount(0);
    return (await img.getAttribute('src')) ?? '';
  };
  expect(await sheet(9)).toMatch(/mark-t1/);
  expect(await sheet(10)).toMatch(/wizard-elemental-t2/);
  expect(await sheet(20)).toMatch(/wizard-elemental-t3/);
});

test('the party shows each companion as the figure picked, in full colour', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // The Chronicler stands in full for the opening.
  expect(await loaded(page, '.chronicler .chron-figure')).toBe(1);
  expect(await loaded(page, '.party-line .mg-portrait img')).toBe(4);
  // Each of the family wears the figure picked for them, in full colour.
  await expect(page.locator('.party-line .mg-portrait--sketch')).toHaveCount(0);
  await page.locator('button[data-action="party-open"]').click();
  // Seven on the roster of a new save, each with a picture in colour: the six who chose and Basher. Seven more join as the campaign is won.
  await expect(page.locator('button.party-card .picture')).toHaveCount(7);
  expect(await loaded(page, 'button.party-card .picture img')).toBe(7);
  await expect(page.locator('button.party-card .picture.sketch')).toHaveCount(0);
  await expect(page.locator('button.party-card .picture.bare')).toHaveCount(0);
  await expect(page.locator('.party-next')).toHaveText('Next to join: Brannoc, once you win The Ford at Greywater.');
  // A save that has won the first seven missions marches with all fourteen, each in a painting of their own people.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    const s = raw.slots[raw.active];
    for (const id of ['m1-laying-plans', 'm2-attack-by-stratagem', 'm3-weak-points-and-strong', 'm4-manoeuvring', 'm5-terrain', 'm6-the-use-of-spies', 'm7-the-nine-situations']) s.wins[id] = { best: 700, difficulty: 'easy', turns: 6 };
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await page.locator('button.card[data-id="m1-laying-plans"]').click();
  await page.locator('button[data-action="party-open"]').click();
  await expect(page.locator('button.party-card .picture')).toHaveCount(14);
  expect(await loaded(page, 'button.party-card .picture img')).toBe(14);
  await expect(page.locator('button.party-card .picture.sketch')).toHaveCount(0);
  await expect(page.locator('button.party-card[data-id="brannoc"] .card-body')).toContainText('Forgeborn Warden, Controller');
  await expect(page.locator('button.party-card[data-id="brannoc"] img')).toHaveAttribute('src', /forgeborn-warden-m-t1/);
  await expect(page.locator('.party-next')).toHaveCount(0);
  await wellFormed(page);
});

test('a picture that fails to load gives way to the crest card', async ({ page }) => {
  await page.route('**/assets/cast/mark-t1-*', (r) => r.abort());
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();
  const fig = page.locator('.mg-commander .mg-portrait');
  await expect(fig).toHaveClass(/bare/);
  await expect(fig.locator('.crest-card')).toBeVisible();
  await expect(fig.locator('.crest-card')).toContainText('Mark');
  await expect(fig.locator('img')).toBeHidden();
});

test('with painted art switched off no screen holds a picture', async ({ page }) => {
  await page.goto('/?e2e&art=off');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.picture, .chron-art')).toHaveCount(0);
  await begin(page);
  await expect(page.locator('.picture, .chron-art')).toHaveCount(0);
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toBeVisible();
});

test('the pictures a new player chooses from are there with the network off', async ({ page, context }) => {
  await page.goto('/?art=on');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
  // The worker keeps each picture as it loads. After first paint the game warms the ones this save needs.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 150; i++) {
      const keys = await caches.keys();
      const cache = keys[0] ? await caches.open(keys[0]) : undefined;
      const cast = cache ? (await cache.keys()).filter((r) => r.url.includes('/assets/cast/')).length : 0;
      // Eight race tiles, four Chronicler files and the first look of each of the fifteen figures on offer.
      if (cast >= 27) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('The painted cast never reached the offline cache.');
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // A new player can choose with the network off: every figure on offer is there.
  await page.locator('[data-action="quick-start"]').click();
  expect(await loaded(page, 'button[data-action="pick-look"] .mg-portrait img')).toBe(15);
  await page.locator('button[data-action="title"]').last().click();
  await begin(page);
  expect(await loaded(page, '.chronicler .chron-figure')).toBe(1);
  await context.setOffline(false);
});

test('character select says which callings a people takes to, and what a kindred hero gains', async ({ page }) => {
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  const kin = page.locator('.mg-select-people .mg-kin');
  // A Human is at home in any calling.
  await expect(kin).toContainText('Adaptable. At home in every calling. HP +2%.');
  await page.locator('[data-action="pick-look"][data-id="paladin"]').click();
  await page.locator('[data-action="pick-race"][data-id="dwarf"]').click();
  await expect(kin).toHaveClass(/is-on/);
  await expect(kin).toContainText('Forge-hard. Paladin is a kindred calling. Armour +3%.');
  // The peoples who take to the chosen class wear a star on their faces.
  await expect(page.locator('[data-action="pick-race"][data-id="dwarf"] .mg-badge--kin')).toHaveCount(1);
  await expect(page.locator('[data-action="pick-race"][data-id="dragonblood"] .mg-badge--kin')).toHaveCount(1);
  await expect(page.locator('[data-action="pick-race"][data-id="elf"] .mg-badge--kin')).toHaveCount(0);
  // The class faces follow the people chosen: a Dwarf sees Dwarves, and the Paladin's face is no longer the Dragonblood.
  await expect(page.locator('[data-action="pick-look"][data-id="paladin"] img')).toHaveAttribute('src', /dwarf-paladin-t1/);
  await expect(page.locator('[data-action="pick-look"][data-id="rogue"] img')).toHaveAttribute('src', /dwarf-rogue-t1/);
  await page.locator('[data-action="pick-race"][data-id="elf"]').click();
  await expect(kin).not.toHaveClass(/is-on/);
  await expect(page.locator('[data-action="pick-look"][data-id="paladin"] img')).toHaveAttribute('src', /elf-paladin-t1/);
  await expect(kin).toContainText('Kindred callings: Ranger, Druid, Wizard, Spellcaster, Rogue. In one of them: Damage +2% and healing +2%.');
  // The people's own skill is named where the people is chosen.
  await expect(page.locator('.mg-select-people')).toContainText('Once a battle, Swift Stride hastens you for 2 turns.');
});

test('a small drawing beside the portrait follows the weapon in hand', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  // Character select says what the commander starts with.
  const held = page.locator('.mg-select-name .mg-inhand');
  await expect(held).toHaveAttribute('aria-label', 'In hand: Staff, in both hands');
  await page.locator('[data-action="pick-look"][data-id="becks"]').click();
  await expect(held).toHaveAttribute('aria-label', 'In hand: Axe');
  // Each drawing is as large as a touch target and sits inside the screen.
  const box = await held.locator('svg').first().boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.locator('.mg-select [data-action="title"]').click();
  await begin(page);
  await page.evaluate(() => (window as unknown as { __mg: { become: (c: string, l: number, s?: string) => void } }).__mg.become('warrior', 1));
  await page.goto('/?e2e&art=on');
  await page.locator('button[data-action="sheet"]').last().click();
  const onSheet = page.locator('.hero-art .mg-inhand');
  const before = (await onSheet.locator('.mg-inhand-name').textContent()) ?? '';
  expect(before.length).toBeGreaterThan(2);
  // Change the gear, and the drawing changes with it. The painting stays as painted.
  const painting = await page.locator('.hero-art .picture img').getAttribute('src');
  await page.locator('[data-action="refit"]').click();
  await page.locator('[data-action="cr-weapon"][data-id="axe"]').click();
  await page.locator('[data-action="cr-offhand"][data-id="shield"]').click();
  await expect(page.locator('.gear-now .mg-inhand-name')).toHaveText('Axe and shield');
  await expect(page.locator('.gear-now .mg-inhand svg')).toHaveCount(2);
  await page.locator('[data-action="cr-weapon"][data-id="greataxe"]').click();
  await expect(page.locator('.gear-now .mg-inhand-name')).toHaveText('Two-handed axe');
  await expect(page.locator('.gear-now .mg-inhand svg')).toHaveCount(1);
  await page.locator('[data-action="cr-next"]').click();
  await page.locator('[data-action="cr-next"]').click();
  await expect(onSheet.locator('.mg-inhand-name')).toHaveText('Two-handed axe');
  await expect(page.locator('.hero-art .picture img')).toHaveAttribute('src', painting!);
  expect(errors).toEqual([]);
});
