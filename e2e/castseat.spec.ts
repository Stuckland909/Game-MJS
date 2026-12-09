import { expect, test, type Browser, type Page } from '@playwright/test';

const e2e = (url: string): string => url.replace('/#', '/?e2e#');
const sealWithBot = (page: Page): Promise<void> => page.evaluate(() => (window as unknown as { __mg: { sealWithBot: () => void } }).__mg.sealWithBot());
const noSideScroll = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** A phone that has never run the game: no save, nothing stored. */
async function phone(browser: Browser, errors: string[]): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return page;
}

/** Mark calls a warband from a device with no save and returns the invite. */
async function host(page: Page, players: number): Promise<string> {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: /^Warband/ }).click();
  await expect(page.locator('.mg-seat[data-id="cast:mark"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: `${players} players` }).click();
  if (players < 4) await page.locator('button[data-action="band-mate"]', { hasText: /^Ety / }).click();
  await page.locator('.mg-dock [data-action="band-go"]').click();
  await expect(page.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  return page.locator('#post-link').inputValue();
}

test('a device with no save takes a family seat, picks a calling and fights, and the other device shows the same', async ({ browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  const a = await phone(browser, errors);
  const b = await phone(browser, errors);
  const invite = await host(a, 2);

  // Becks opens the invite on a phone that has never seen the game. The seat opens on the starter, with the title and the gift.
  await b.goto(e2e(invite));
  await expect(b.getByRole('heading', { name: 'Mark calls you to the warband' })).toBeVisible();
  await b.locator('.mg-seat[data-id="cast:becks"]').click();
  await expect(b.locator('.mg-who-card')).toContainText('Shieldmaiden. Human Berserker, Shieldbreaker path. Keeps Shield Charge.');
  // The calling is hers to choose, from the lists the company screen uses.
  await b.getByRole('button', { name: 'Change this calling' }).click();
  const sheet = b.locator('.mg-company-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-action="muster-race"][aria-pressed="true"]')).toHaveAttribute('data-id', 'human');
  await expect(sheet.locator('[data-action="muster-class"][aria-pressed="true"]')).toHaveAttribute('data-id', 'berserker');
  await sheet.locator('[data-action="muster-race"][data-id="orc"]').click();
  await sheet.locator('[data-action="muster-class"][data-id="paladin"]').click();
  await sheet.locator('[data-action="muster-spec"]').first().click();
  expect(await noSideScroll(b)).toBe(true);
  await sheet.locator('.mg-dock [data-action="muster-close"]').click();
  await expect(sheet).toHaveCount(0);
  await expect(b.locator('.mg-who-card')).toContainText('Shieldmaiden. Orc Paladin');
  await expect(b.locator('.mg-who-card')).toContainText('Keeps Shield Charge.');
  await expect(b.locator('.mg-seat[data-id="cast:becks"] img')).toHaveAttribute('src', /orc-paladin-f-t1/);
  await b.locator('button[data-action="band-mate"]', { hasText: /^Jus / }).click();
  await expect(b.locator('.mg-dock [data-action="band-go"]')).toContainText('Take the seat as Becks');
  await b.locator('.mg-dock [data-action="band-go"]').click();
  await expect(b.getByRole('heading', { name: 'Everyone is here' })).toBeVisible();
  const fromBecks = await b.locator('#post-link').inputValue();

  // Her own device fields her as an Orc Paladin who keeps Shield Charge.
  await b.getByRole('button', { name: 'Give orders for turn 1' }).click();
  await expect(b.locator('.orders-list li')).toHaveCount(4);
  const mine = b.locator('.mg-unit', { hasText: 'Becks' });
  await expect(mine.locator('img')).toHaveAttribute('src', /orc-paladin-f-t1/);
  await mine.click();
  await expect(b.locator('#app')).toContainText('Shield Charge');

  // Mark's device builds the same commander from the link: the same calling and the same painting.
  await a.goto(e2e(fromBecks));
  await expect(a.locator('.orders-list li')).toHaveCount(4);
  await expect(a.locator('.orders-list li', { hasText: "under Becks's command" })).toHaveCount(2);
  await sealWithBot(a);
  await expect(a.getByRole('heading', { name: 'Your orders are sealed' })).toBeVisible();
  const line = a.locator('.band-seats li', { hasText: 'Becks' });
  await expect(line).toContainText('Orc Paladin');
  await expect(line.locator('img')).toHaveAttribute('src', /orc-paladin-f-t1/);
  expect(await noSideScroll(a)).toBe(true);
  const fromMark = await a.locator('#post-link').inputValue();

  // She seals, the turn resolves on her device, and the battle goes on to turn 2.
  await b.goto(e2e(fromMark));
  await sealWithBot(b);
  await expect(b.locator('#app')).toContainText(/turn 2/i);

  // The phone remembers. A new warband opens on Becks, still an Orc Paladin, and no save was made for it.
  await b.goto('/?e2e');
  const skip = b.getByRole('button', { name: 'Continue', exact: true });
  if (await skip.count()) await skip.click();
  await b.getByRole('button', { name: /^Play together/ }).click();
  await b.getByRole('button', { name: /^Warband/ }).click();
  await expect(b.locator('.mg-seat[data-id="cast:becks"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(b.locator('.mg-who-card')).toContainText('Orc Paladin');
  expect(await b.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mg.slots')).map((k) => localStorage.getItem(k)).join('')) ).not.toContain('"sheet"');
  expect(errors).toEqual([]);
});

test('two devices that pick the same person: one keeps them, and the other is told who by name', async ({ browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  const [a, b, c, d] = [await phone(browser, errors), await phone(browser, errors), await phone(browser, errors), await phone(browser, errors)];
  const invite = await host(a, 4);

  // Becks takes the second seat on one phone. Kenny takes the same seat on another, from the same invite.
  await b.goto(e2e(invite));
  await b.locator('.mg-seat[data-id="cast:becks"]').click();
  await b.locator('.mg-dock [data-action="band-go"]').click();
  await expect(b.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  const fromBecks = await b.locator('#post-link').inputValue();
  await d.goto(e2e(invite));
  await d.locator('.mg-seat[data-id="cast:kenny"]').click();
  await d.locator('.mg-dock [data-action="band-go"]').click();
  const fromKenny = await d.locator('#post-link').inputValue();

  // A third phone has only seen Kenny's link, so Becks looks free there and is taken a second time.
  await c.goto(e2e(fromKenny));
  await expect(c.locator('.mg-seat[data-id="cast:kenny"]')).toBeDisabled();
  await c.locator('.mg-seat[data-id="cast:becks"]').click();
  await c.locator('.mg-dock [data-action="band-go"]').click();
  await expect(c.getByRole('heading', { name: 'The warband musters' })).toBeVisible();

  // The first Becks reaches it. One of each: the game keeps the first, and this phone is told who, by name.
  await c.goto(e2e(fromBecks));
  await expect(c.getByText('Someone else is playing Becks on another device, and the game keeps theirs. Pick someone else.')).toBeVisible();
  await expect(c.locator('.mg-seat[data-id="cast:becks"]')).toBeDisabled();
  await expect(c.locator('.mg-seat[data-id="cast:becks"]')).toContainText('Taken');
  // A phone that opens a link with Becks in it cannot pick her either.
  await c.locator('.mg-seat[data-id="cast:izzee"]').click();
  await expect(c.locator('.mg-dock [data-action="band-go"]')).toContainText('Take the seat as Izzee');
  expect(errors).toEqual([]);
});

/** The link on the screen that shows a sealed code. */
async function link(page: Page): Promise<string> {
  return page.locator('#post-link').inputValue();
}

test('co-op by post: two devices with no save each command one of the family', async ({ browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  const a = await phone(browser, errors);
  const b = await phone(browser, errors);

  await a.goto('/?e2e');
  await a.getByRole('button', { name: 'Continue', exact: true }).click();
  await a.getByRole('button', { name: /^Play together/ }).click();
  await a.getByRole('button', { name: 'Share one command between two players' }).click();
  await expect(a.getByRole('heading', { name: 'Co-op by post' })).toBeVisible();
  // The family stand first. Becks sits as herself and picks her own calling, with no save on the device.
  await expect(a.locator('button[data-action="duel-hero"]').first()).toHaveAttribute('data-id', 'cast:mark');
  await a.locator('button[data-action="duel-hero"][data-id="cast:becks"]').click();
  await expect(a.locator('button[data-action="duel-hero"][data-id="cast:becks"]')).toContainText('Becks, Human Berserker');
  await expect(a.locator('button[data-action="duel-mate"][data-id="becks"]')).toBeDisabled();
  await a.getByRole('button', { name: 'Change this calling' }).click();
  const sheet = a.locator('.mg-company-sheet');
  await expect(sheet).toBeVisible();
  await sheet.locator('[data-action="muster-race"][data-id="orc"]').click();
  await sheet.locator('[data-action="muster-class"][data-id="paladin"]').click();
  await sheet.locator('[data-action="muster-spec"]').first().click();
  await sheet.locator('.mg-dock [data-action="muster-close"]').click();
  await expect(sheet).toHaveCount(0);
  await expect(a.locator('button[data-action="duel-hero"][data-id="cast:becks"]')).toContainText('Becks, Orc Paladin');
  await expect(a.locator('button[data-action="duel-mate"][data-id="kenny"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await noSideScroll(a)).toBe(true);
  await a.getByRole('button', { name: 'Make the link' }).click();
  const call = await link(a);

  // Izzee answers. Becks and Kenny are in the game already, so neither can be picked again.
  await b.goto(e2e(call));
  await expect(b.getByRole('heading', { name: 'Becks asks you to share a command' })).toBeVisible();
  await expect(b.locator('button[data-action="duel-hero"][data-id="cast:becks"]')).toBeDisabled();
  await expect(b.locator('button[data-action="duel-hero"][data-id="cast:kenny"]')).toBeDisabled();
  await expect(b.locator('button[data-action="duel-mate"][data-id="becks"]')).toBeDisabled();
  await expect(b.locator('button[data-action="duel-mate"][data-id="kenny"]')).toBeDisabled();
  await b.locator('button[data-action="duel-hero"][data-id="cast:izzee"]').click();
  await expect(b.getByRole('button', { name: 'Take the field' })).toBeEnabled();
  await b.getByRole('button', { name: 'Take the field' }).click();
  await expect(b.locator('.orders-list li')).toHaveCount(4);
  await expect(b.locator('.orders-list li', { hasText: "under Becks's command" })).toHaveCount(2);
  await expect(b.locator('.mg-unit', { hasText: 'Izzee' }).locator('img')).toHaveAttribute('src', /izzee-t1/);
  await sealWithBot(b);
  await expect(b.getByRole('heading', { name: 'Sealed orders for turn 1, for Becks' })).toBeVisible();
  const first = await link(b);

  // Becks's device fields her as the Orc Paladin she chose, with her gift, and the turn resolves.
  await a.goto(e2e(first));
  await expect(a.locator('.orders-list li', { hasText: "under Izzee's command" })).toHaveCount(2);
  const mine = a.locator('.mg-unit', { hasText: 'Becks' });
  await expect(mine.locator('img')).toHaveAttribute('src', /orc-paladin-f-t1/);
  await mine.click();
  await expect(a.locator('#app')).toContainText('Shield Charge');
  await sealWithBot(a);
  await expect(a.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
  await a.locator('button[data-action="close-report"]').click();
  await expect(a.locator('.turn')).toContainText('Turn 2 of');
  expect(errors).toEqual([]);
});

test('pass and play: two of the family face each other, and one person cannot sit on both sides', async ({ browser }) => {
  const errors: string[] = [];
  const page = await phone(browser, errors);
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: /Pass and play/ }).click();
  await expect(page.getByRole('heading', { name: 'Pass and play' })).toBeVisible();
  await page.locator('button[data-action="duel-hero"][data-p="0"][data-id="cast:kenny"]').click();
  await expect(page.locator('button[data-action="duel-hero"][data-p="1"][data-id="cast:kenny"]')).toBeDisabled();
  await page.locator('button[data-action="duel-hero"][data-p="1"][data-id="cast:becks"]').click();
  await expect(page.locator('button[data-action="duel-hero"][data-p="0"][data-id="cast:becks"]')).toBeDisabled();
  // A commander leaves their own party, so each side picks one more companion.
  const start = page.getByRole('button', { name: 'Begin the duel' });
  await expect(start).toBeDisabled();
  await page.locator('button[data-action="duel-mate"][data-p="0"][data-id="ally"]').click();
  await page.locator('button[data-action="duel-mate"][data-p="1"][data-id="osric"]').click();
  await expect(start).toBeEnabled();
  expect(await noSideScroll(page)).toBe(true);
  await start.click();
  await expect(page.getByRole('heading', { name: 'Pass the device to Kenny' })).toBeVisible();
  await page.getByRole('button', { name: 'I am Kenny. Show me the field' }).click();
  await expect(page.locator('.mg-unit', { hasText: 'Kenny' }).first().locator('img')).toHaveAttribute('src', /kenny-t2/);
  expect(errors).toEqual([]);
});

test('Basher takes a seat as the Gnome Cleric she is, and nobody chooses a calling for her', async ({ browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  const a = await phone(browser, errors);
  const b = await phone(browser, errors);
  const invite = await host(a, 2);

  await b.goto(e2e(invite));
  await b.locator('.mg-seat[data-id="cast:basher"]').click();
  await expect(b.locator('.mg-who-card')).toContainText('Gnome Cleric, War Chaplain path. Keeps Set the Dogs On');
  await expect(b.getByRole('button', { name: 'Change this calling' })).toHaveCount(0);
  await expect(b.locator('.mg-seat[data-id="cast:basher"] img')).toHaveAttribute('src', /basher-t1/);
  // She cannot also come along as a companion.
  await expect(b.locator('button[data-action="band-mate"]', { hasText: /^Basher / })).toBeDisabled();
  await b.locator('button[data-action="band-mate"]', { hasText: /^Jus / }).click();
  await expect(b.locator('.mg-dock [data-action="band-go"]')).toContainText('Take the seat as Basher');
  expect(await noSideScroll(b)).toBe(true);
  await b.locator('.mg-dock [data-action="band-go"]').click();
  await expect(b.getByRole('heading', { name: 'Everyone is here' })).toBeVisible();
  const fromBasher = await b.locator('#post-link').inputValue();

  // On her own device she has the dogs and the Cleric's kit.
  await b.getByRole('button', { name: 'Give orders for turn 1' }).click();
  const mine = b.locator('.mg-unit', { hasText: 'Basher' });
  await expect(mine.locator('img')).toHaveAttribute('src', /basher-t1/);
  await mine.click();
  await expect(b.locator('#app')).toContainText('Set the Dogs On');
  await expect(b.locator('#app')).toContainText('Salve');

  // Mark's device reads the same commander from the link.
  await a.goto(e2e(fromBasher));
  await expect(a.locator('.orders-list li', { hasText: "under Basher's command" })).toHaveCount(2);
  await sealWithBot(a);
  const line = a.locator('.band-seats li', { hasText: 'Basher' });
  await expect(line).toContainText('Gnome Cleric');
  await expect(line.locator('img')).toHaveAttribute('src', /basher-t1/);
  const fromMark = await a.locator('#post-link').inputValue();
  await b.goto(e2e(fromMark));
  await sealWithBot(b);
  await expect(b.locator('#app')).toContainText(/turn 2/i);
  expect(errors).toEqual([]);
});
