import { expect, test, type Page } from '@playwright/test';
import { begin } from './start';

const watch = (page: Page, errors: string[]): void => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};
const e2e = (url: string): string => url.replace('/#', '/?e2e#');
const sealWithBot = (page: Page): Promise<void> => page.evaluate(() => (window as unknown as { __mg: { sealWithBot: () => void } }).__mg.sealWithBot());
const noSideScroll = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** The latest link this device would post: from the waiting panel, or from "Share the latest". */
async function latest(page: Page): Promise<string> {
  const report = page.locator('button[data-action="close-report"]');
  if (await report.count()) await report.click();
  if ((await page.locator('#post-link').count()) === 0) await page.locator('button[data-action="band-share"]').first().click();
  return page.locator('#post-link').inputValue();
}

test('a warband of three plays one battle on three devices by passing links', async ({ browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  const pages: Page[] = [];
  for (let i = 0; i < 3; i++) {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    watch(page, errors);
    pages.push(page);
  }
  const [a, b, c] = pages as [Page, Page, Page];

  // Mark makes the game: three players, their names, a commander and a companion.
  await a.goto('/?e2e');
  await a.getByRole('button', { name: 'Continue', exact: true }).click();
  // The family can be picked once this device's save has chosen their callings.
  await begin(a);
  await a.locator('button[data-action="title"]').last().click();
  await a.getByRole('button', { name: /^Play together/ }).click();
  await a.getByRole('button', { name: /^Warband/ }).click();
  await expect(a.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
  // The picker opens on this device's own commander, in the seat that carries his name.
  await expect(a.locator('.mg-seat[data-id="cast:mark"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(a.locator('.mg-seat')).toHaveCount(8);
  // Basher is ready-made, and her seat is open too: she commands as the Gnome Cleric she is.
  await expect(a.locator('.mg-seat[data-id="cast:basher"]')).toBeEnabled();
  await a.getByRole('button', { name: '3 players' }).click();
  // Three players put the host's companion in the fourth place.
  await expect(a.locator('.mg-dock [data-action="band-go"]')).toBeDisabled();
  await expect(a.getByText('Pick a companion to go on.')).toBeVisible();
  await a.locator('button[data-action="band-mate"]', { hasText: /^Ety / }).click();
  // The companion who comes along cannot also be a seat.
  await expect(a.locator('.mg-seat[data-id="cast:ethan"]')).toBeDisabled();
  expect(await noSideScroll(a)).toBe(true);
  await a.locator('.mg-dock [data-action="band-go"]').click();
  await expect(a.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  await expect(a.locator('.band-seats li')).toHaveCount(3);
  await expect(a.locator('.band-seats li', { hasText: 'Seat 3' })).toContainText('Not here yet');
  const invite = await a.locator('#post-link').inputValue();
  expect(invite).toContain('#p=MGP1.');
  // Before turn 1 the box is an invite, not "the latest".
  await expect(a.getByRole('heading', { name: 'Invite the others' })).toBeVisible();
  expect(await noSideScroll(a)).toBe(true);

  // Kenny opens the invite and takes a seat as himself. Mark's seat and Ety's are shut.
  await b.goto(e2e(invite));
  await expect(b.getByRole('heading', { name: 'Mark calls you to the warband' })).toBeVisible();
  await expect(b.locator('.mg-seat[data-id="cast:mark"]')).toBeDisabled();
  await expect(b.locator('.mg-seat[data-id="cast:mark"]')).toContainText('Taken');
  await expect(b.locator('.mg-seat[data-id="cast:ethan"]')).toBeDisabled();
  await b.locator('.mg-seat[data-id="cast:kenny"]').click();
  await expect(b.locator('.mg-who-card')).toContainText('Forgeborn Titan');
  await expect(b.locator('.mg-dock [data-action="band-go"]')).toContainText('Take the seat as Kenny');
  expect(await noSideScroll(b)).toBe(true);
  await b.locator('.mg-dock [data-action="band-go"]').click();
  await expect(b.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  await expect(b.locator('.band-seats li', { hasText: 'Kenny' })).toContainText('(you)');
  await expect(b.locator('.band-seats li', { hasText: 'Seat 3' })).toContainText('Not here yet');
  const fromKenny = await b.locator('#post-link').inputValue();
  expect(await noSideScroll(b)).toBe(true);

  // Jus opens Kenny's link, which carries Mark's seat too. All three are seated, so the field opens.
  await c.goto(e2e(fromKenny));
  await expect(c.locator('.mg-seat[data-id="cast:kenny"]')).toBeDisabled();
  await c.locator('.mg-seat[data-id="cast:justine"]').click();
  await c.locator('.mg-dock [data-action="band-go"]').click();
  // The last to join is told to post a link before anything else: the others cannot start without it.
  await expect(c.getByRole('heading', { name: 'Everyone is here' })).toBeVisible();
  await expect(c.getByText('Mark and Kenny cannot start until they open your link.')).toBeVisible();
  const fromJus = await c.locator('#post-link').inputValue();
  await c.getByRole('button', { name: 'Give orders for turn 1' }).click();
  await expect(c.locator('.orders-list li')).toHaveCount(4);
  // Jus commands one unit. The other three are under the others' command.
  await expect(c.locator('.orders-list li', { hasText: "command" })).toHaveCount(3);
  await expect(c.locator('.orders-list li', { hasText: '(yours)' })).toHaveCount(1);

  // Mark and Kenny open Jus's link and the field opens for them.
  for (const p of [a, b]) {
    await p.goto(e2e(fromJus));
    await expect(p.locator('.orders-list li')).toHaveCount(4);
  }
  await expect(a.locator('.orders-list li', { hasText: 'command' })).toHaveCount(2);
  await expect(b.locator('.orders-list li', { hasText: 'command' })).toHaveCount(3);
  // A link with nothing new is told so on the battle screen too.
  await a.goto(e2e(fromJus));
  await expect(a.locator('.orders-list li')).toHaveCount(4);
  await expect(a.getByText('That link holds nothing new. This device is already up to date.')).toBeVisible();
  // The objective says what the warband rule is.
  await expect(a.getByText('Keep at least one commander standing.')).toBeVisible();

  // Mark seals first and sees the waiting panel: his seat sealed, the others waiting.
  await sealWithBot(a);
  await expect(a.getByRole('heading', { name: 'Your orders are sealed' })).toBeVisible();
  await expect(a.locator('.band-seats li', { hasText: 'Mark' })).toContainText('Sealed');
  await expect(a.locator('.band-seats li', { hasText: 'Kenny' })).toContainText('Waiting');
  await expect(a.locator('.band-seats li', { hasText: 'Jus' })).toContainText('Waiting');
  expect(await noSideScroll(a)).toBe(true);

  // A device remembers its game. After a reload the title screen offers to resume it.
  const markLink = await a.locator('#post-link').inputValue();
  await a.goto('about:blank');
  await a.goto('/?e2e');
  await a.locator('[data-action="band-resume"]').click();
  await expect(a.getByRole('heading', { name: 'Your orders are sealed' })).toBeVisible();
  // A link the device already holds says so, and changes nothing.
  await a.goto(e2e(markLink));
  await expect(a.getByText('That link holds nothing new. This device is already up to date.')).toBeVisible();
  await expect(a.getByRole('heading', { name: 'Your orders are sealed' })).toBeVisible();

  // The others read Mark's link, seal, and pass links on. The last seal resolves the turn on its device.
  // A link for a game this device already holds joins it. It never starts the game again.
  for (const p of [b, c]) await p.goto(e2e(markLink));
  await expect(b.getByRole('heading', { name: 'Who are you?' })).toHaveCount(0);

  let ended = false;
  for (let turn = 1; turn <= 40 && !ended; turn++) {
    for (const p of [a, b, c]) {
      const rep = p.locator('button[data-action="close-report"]');
      if (await rep.count()) await rep.click();
      if ((await p.locator('button.seal').count()) === 0) continue;
      await sealWithBot(p);
      const link = await latest(p);
      for (const q of pages) if (q !== p) await q.goto(e2e(link));
    }
    for (const p of pages) {
      const rep = p.locator('button[data-action="close-report"]');
      if (await rep.count()) await rep.click();
    }
    ended = (await a.getByRole('heading', { name: /^The field is (won|lost)$/ }).count()) > 0;
  }
  expect(ended).toBe(true);
  // Every device lands on the same ending. Fourth-wall check: nothing in it is a score.
  for (const p of pages) {
    await expect(p.getByRole('heading', { name: /^The field is (won|lost)$/ })).toBeVisible();
    await expect(p.locator('.coop-spoils')).toBeVisible();
  }
  // Each device pays its own saved commander, once. Mark's device holds one: experience, and on a win a piece of warband spoils.
  await expect(a.locator('.coop-spoils')).toContainText(/Mark gains (100|40) experience/);
  const wonIt = (await a.getByRole('heading', { name: 'The field is won' }).count()) > 0;
  await expect(a.locator('.coop-spoils .coop-prize')).toHaveCount(wonIt ? 1 : 0);
  if (wonIt) await expect(a.locator('.coop-spoils')).toContainText('Only a battle fought together gives this.');
  // A device with no saved commander is told how to keep the next one.
  for (const p of pages) await expect(p.locator('.coop-spoils')).toContainText(/gains (100|40) experience|no saved commander/);
  const heads = await Promise.all(pages.map((p) => p.getByRole('heading', { name: /^The field is (won|lost)$/ }).innerText()));
  expect(new Set(heads).size).toBe(1);
  expect(await noSideScroll(a)).toBe(true);

  // A finished game is not offered for resuming on the title screen.
  await b.locator('button[data-action="menu"]').click();
  await expect(b.locator('[data-action="band-resume"]')).toHaveCount(0);

  // A fifth device opening the link of a full game is told the game is full and given a next step.
  const late = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  watch(late, errors);
  await late.goto(e2e(fromJus));
  await expect(late.getByText('That game is full.')).toBeVisible();
  await expect(late.getByRole('button', { name: 'Main menu' })).toBeVisible();
  await late.getByRole('button', { name: 'Start a new warband game' }).first().click();
  await expect(late.getByRole('heading', { name: 'Who are you?' })).toBeVisible();

  // A damaged code is refused with a sentence, and a code for another game is named as such.
  await b.getByRole('button', { name: /^Play together/ }).click();
  await b.locator('#post-in').fill('MGP1.not-a-code');
  await b.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(b.locator('.warn-line')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a warband of six musters on six devices and fights two turns by passing links', async ({ browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  const pages: Page[] = [];
  for (let i = 0; i < 6; i++) {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    watch(page, errors);
    pages.push(page);
  }
  const host = pages[0]!;
  const last = pages[5]!;

  // Mark makes the game for six. Six seats are six commanders, so no companion is asked for.
  await host.goto('/?e2e');
  await host.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(host);
  await host.locator('button[data-action="title"]').last().click();
  await host.getByRole('button', { name: /^Play together/ }).click();
  await host.getByRole('button', { name: /^Warband/ }).click();
  await host.getByRole('button', { name: '6 players' }).click();
  await expect(host.getByText('Six seats.')).toBeVisible();
  expect(await noSideScroll(host)).toBe(true);
  await host.locator('.mg-dock [data-action="band-go"]').click();
  await expect(host.locator('.band-seats li')).toHaveCount(6);
  let link = await host.locator('#post-link').inputValue();

  // Five more take a seat each, every one from the link of the player before.
  const seats = ['kenny', 'justine', 'ethan', 'becks', 'izzee'];
  for (const [i, who] of seats.entries()) {
    const p = pages[i + 1]!;
    await p.goto(e2e(link));
    await p.locator(`.mg-seat[data-id="cast:${who}"]`).click();
    await p.locator('.mg-dock [data-action="band-go"]').click();
    link = await p.locator('#post-link').inputValue();
  }
  await expect(last.getByRole('heading', { name: 'Everyone is here' })).toBeVisible();
  await last.getByRole('button', { name: 'Give orders for turn 1' }).click();
  // Six commanders stand on the field: the mission's four places and two more.
  await expect(last.locator('.orders-list li')).toHaveCount(6);
  await expect(last.locator('.orders-list li', { hasText: '(yours)' })).toHaveCount(1);
  expect(await noSideScroll(last)).toBe(true);
  for (const p of pages.slice(0, 5)) {
    await p.goto(e2e(link));
    await expect(p.locator('.orders-list li')).toHaveCount(6);
  }

  // Two turns: each seat seals and its link goes to the other five. The last seal resolves the turn.
  for (let turn = 1; turn <= 2; turn++) {
    for (const p of pages) {
      const rep = p.locator('button[data-action="close-report"]');
      if (await rep.count()) await rep.click();
      if ((await p.locator('button.seal').count()) === 0) continue;
      await sealWithBot(p);
      const sent = await latest(p);
      for (const q of pages) if (q !== p) await q.goto(e2e(sent));
    }
    for (const p of pages) {
      const rep = p.locator('button[data-action="close-report"]');
      if (await rep.count()) await rep.click();
    }
  }
  // Every device holds the same game, two turns on.
  for (const p of pages) {
    // The device that resolved the turn shows the report with its own way on. The others show the plain report.
    const on = p.getByRole('button', { name: 'Give orders for turn 3' }).or(p.locator('button[data-action="close-report"]'));
    if (await on.count()) await on.first().click();
    await expect(p.getByText('Turn 3 of 16')).toBeVisible();
    await expect(p.locator('button.seal')).toHaveCount(1);
  }
  expect(await noSideScroll(host)).toBe(true);
  expect(errors).toEqual([]);
});

test('a warband of ten: the host picks ten seats on a phone and the muster lists them all', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();
  await page.getByRole('button', { name: /^Play together/ }).click();
  await expect(page.getByText('Two to ten players share one battle')).toBeVisible();
  await page.getByRole('button', { name: /^Warband/ }).click();
  // Nine sizes, two to ten. Each is a full touch target and the row wraps on a narrow screen.
  const sizes = page.locator('button[data-action="band-n"]');
  await expect(sizes).toHaveCount(9);
  for (let i = 0; i < 9; i++) {
    const box = (await sizes.nth(i).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('button', { name: '10 players' }).click();
  await expect(page.getByRole('button', { name: '10 players' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Ten seats\. Each player opens your invite/)).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  // Ten seats are ten commanders, so no companion is asked for.
  await expect(page.locator('button[data-action="band-mate"]')).toHaveCount(0);
  await page.locator('.mg-dock [data-action="band-go"]').click();
  await expect(page.getByRole('heading', { name: 'The warband musters' })).toBeVisible();
  await expect(page.locator('.band-seats li')).toHaveCount(10);
  await expect(page.locator('.band-seats li', { hasText: 'Seat 10' })).toContainText('Not here yet');
  expect(await page.locator('#post-link').inputValue()).toContain('#p=MGP1.');
  expect(await noSideScroll(page)).toBe(true);
  expect(errors).toEqual([]);
});
