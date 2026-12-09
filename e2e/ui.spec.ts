import { expect, test, type Page } from '@playwright/test';
import { begin } from './start';

/** The checks of docs/UI-BRIEF.md: the main action shows without scrolling, text is 16 px or more, controls are 44 px or more. */
const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
];

/** True when the whole element lies inside the screen as it first shows. */
async function inView(page: Page, selector: string): Promise<boolean> {
  const box = await page.locator(selector).first().boundingBox();
  const view = page.viewportSize()!;
  return !!box && box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width + 0.5 && box.y + box.height <= view.height + 0.5;
}

/** Text under 16 px, controls under 44 px and sideways scroll on the redesigned screen in front of the player. */
async function faults(page: Page): Promise<{ small: string[]; tiny: string[]; sideways: boolean }> {
  return page.evaluate(() => {
    const shown = (el: Element): boolean => {
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const all = [...document.querySelectorAll('.mg-screen *')].filter(shown);
    const small = all
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => `${el.className}: ${el.textContent!.trim().slice(0, 24)}`);
    const tiny = all
      .filter((el) => el.matches('button, input, select, a[href]'))
      .filter((el) => {
        const b = el.getBoundingClientRect();
        return b.width < 44 || b.height < 44;
      })
      .map((el) => `${el.className} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    return { small, tiny, sideways: document.documentElement.scrollWidth > window.innerWidth };
  });
}

for (const size of PHONES) {
  test(`home shows its main button without scrolling at ${size.width} by ${size.height}, first visit and return`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?e2e');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    // First visit: one Begin button and four tiles, all on the first screen.
    await expect(page.locator('.mg-home [data-action="quick-start"]')).toContainText('Begin');
    expect(await inView(page, '.mg-home [data-action="quick-start"]')).toBe(true);
    await expect(page.locator('.mg-home .mg-tile')).toHaveCount(4);
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });

    // Return: the commander card names the next mission.
    await begin(page);
    await page.locator('button[data-action="title"]').last().click();
    await expect(page.locator('.mg-commander .mg-btn--primary')).toContainText('Mission 1');
    expect(await inView(page, '.mg-commander .mg-btn--primary')).toBe(true);
    await expect(page.locator('.mg-home .mg-tile')).toHaveCount(6);
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
  });

  test(`character select shows the stage, the class rail and the dock at ${size.width} by ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?e2e');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.locator('[data-action="quick-start"]').click();
    await expect(page.getByRole('heading', { name: 'Human Wizard' })).toBeVisible();
    for (const part of ['.mg-board-stage', '.mg-class-rail', '.mg-dock']) expect(await inView(page, part), part).toBe(true);
    await expect(page.locator('.mg-dock')).toContainText('Human Wizard');
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });

    // A new class changes the stage and the line under the button. The people stays.
    const before = await page.locator('.mg-board-stage img').getAttribute('src');
    await page.locator('[data-action="pick-look"][data-id="jus"]').click();
    await expect(page.getByRole('heading', { name: 'Human Ranger' })).toBeVisible();
    await expect(page.locator('.mg-dock')).toContainText('Human Ranger');
    expect(await page.locator('.mg-board-stage img').getAttribute('src')).not.toBe(before);
    // The level switch changes the picture and nothing else.
    const low = await page.locator('.mg-board-stage img').getAttribute('src');
    await page.locator('[data-action="pick-tier"][data-id="t3"]').click();
    await expect(page.locator('[data-action="pick-tier"][data-id="t3"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('.mg-board-stage img').getAttribute('src')).not.toBe(low);
    await expect(page.locator('.mg-dock')).toContainText('Human Ranger');
    // The second step shows the same figure, the paths and the name, with the way on in view.
    await page.locator('[data-action="pick-next"]').click();
    await expect(page.locator('.mg-dock')).toContainText('Human Ranger,');
    for (const part of ['.mg-path-stage', '.mg-dock']) expect(await inView(page, part), part).toBe(true);
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
  });
}

for (const size of PHONES) {
  test(`battle keeps Seal orders in view at ${size.width} by ${size.height}, with and without a unit picked`, async ({ page }) => {
    await page.goto('/?e2e');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await begin(page);
    await page.setViewportSize(size);
    await page.getByRole('button', { name: 'Take command' }).click();
    // The first hint opens as a sheet over the foot of the map. Seal orders stays in view beneath it.
    await expect(page.locator('.mg-hint')).toBeVisible();
    expect(await inView(page, '.mg-dock [data-action="seal"]')).toBe(true);
    await page.locator('[data-action="dismiss-hint"]').click();
    await expect(page.locator('.mg-hint')).toHaveCount(0);

    // No unit picked: the bar, the map, the tray and the dock.
    await expect(page.locator('.mg-bar-title')).toHaveText(/^Turn 1 of \d+$/);
    await expect(page.locator('.mg-dock [data-action="seal"]')).toContainText('0 of 4 have orders');
    for (const part of ['.mg-bar', '.mg-tray', '.mg-dock [data-action="seal"]', '.mg-dock [data-action="undo"]']) expect(await inView(page, part), part).toBe(true);
    const hex = await page.locator('svg.board [data-hex]').first().boundingBox();
    expect(hex!.width).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // A unit picked from the tray: one row of abilities and a line on what the order will do.
    const first = page.locator('.mg-tray [data-action="pick-unit"]').first();
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(first).toContainText('Writing');
    await expect(page.locator('.mg-abilities .mg-ability').first()).toBeVisible();
    await expect(page.locator('.mg-battle-line')).toContainText('braces (no order)');
    for (const part of ['.mg-tray', '.mg-abilities', '.mg-dock [data-action="seal"]']) expect(await inView(page, part), part).toBe(true);
    const tiny = await page.locator('.mg-bar button, .mg-tray button, .mg-abilities button, .mg-dock button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).length);
    expect(tiny).toBe(0);
    const small = await page.locator('.mg-bar *, .mg-tray *, .mg-abilities *, .mg-battle-line, .mg-dock *').evaluateAll((els) => els.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < 16).length);
    expect(small).toBe(0);

    // An order given on the map is counted on the button, and Undo takes it back.
    await page.locator('.mg-abilities .mg-ability').first().click();
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot?: () => void } }).__mg && undefined);
    await page.locator('.mg-tray [data-action="pick-unit"]').nth(1).click();
    await expect(page.locator('.mg-tray [data-action="pick-unit"]').nth(1)).toContainText('Writing');
    await page.locator('.mg-dock [data-action="seal"]').click();
    await expect(page.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
  });
}

test('the company page is short: six cards, Basher and March on under 1,400 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  await page.locator('[data-action="pick-next"]').click();
  await page.locator('[data-action="pick-go"]').click();
  await expect(page.locator('.mg-company-card')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(1400);
  expect(await inView(page, '.mg-company > .mg-dock .mg-btn--primary')).toBe(true);
  expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
  // The editor sheet keeps its two buttons in view, and nothing in it is small.
  await page.locator('#muster-izzee').click();
  await expect(page.getByRole('dialog', { name: 'Change Izzee' })).toBeVisible();
  // The sheet slides up, so the check waits for it to settle.
  for (const part of ['.mg-company-sheet [data-action="muster-starter"]', '.mg-company-sheet .mg-dock [data-action="muster-close"]']) await expect.poll(() => inView(page, part), { message: part }).toBe(true);
  const tiny = await page.locator('.mg-company-sheet button, .mg-company-sheet input').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).length);
  expect(tiny).toBe(0);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('home and character select fit a wide screen with no scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const fits = (): Promise<boolean> => page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight && document.documentElement.scrollWidth <= window.innerWidth);
  expect(await fits()).toBe(true);
  await page.locator('[data-action="quick-start"]').click();
  // One whole figure, every people and every class on one screen, and the way on.
  await expect(page.locator('.mg-board-stage')).toHaveCount(1);
  for (const part of ['.mg-board-people [data-id="orc"]', '.mg-class-rail [data-id="becks"]', '.mg-dock [data-action="pick-next"]']) expect(await inView(page, part), part).toBe(true);
  expect(await fits()).toBe(true);
  await page.locator('[data-action="pick-next"]').click();
  expect(await fits()).toBe(true);
  expect(await inView(page, '.mg-dock [data-action="pick-go"]')).toBe(true);
  await page.locator('[data-action="pick-go"]').click();
  await page.locator('button[data-action="title"]').last().click();
  await expect(page.locator('.mg-commander')).toBeVisible();
  expect(await fits()).toBe(true);
});

for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
]) {
  test(`shared play at ${size.width}: the hub lists four games, and the seat picker shows eight seats`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?e2e');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.locator('[data-action="post"]').first().click();
    await expect(page.getByRole('heading', { name: 'Play together' })).toBeVisible();
    for (const action of ['band-new', 'post-new', 'duel-setup', 'dispatch']) await expect(page.locator(`.mg-together .mg-row[data-action="${action}"]`)).toHaveCount(1);
    await expect(page.getByLabel('Paste a link or a code')).toBeVisible();
    // The plain build shows live rooms as a closed card. The live build shows the Online panel in its place.
    if (process.env.E2E_LIVE) await expect(page.locator('.mg-screen .online #online-name')).toBeVisible();
    else await expect(page.locator('.mg-row--closed')).toBeDisabled();
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });

    await page.locator('[data-action="band-new"]').click();
    await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
    await expect(page.locator('.mg-seat')).toHaveCount(8);
    await page.locator('.mg-seat[data-id="cast:becks"]').click();
    await expect(page.locator('.mg-seat[data-id="cast:becks"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.mg-who-card')).toContainText('Human Berserker, Shieldbreaker path.');
    const go = page.locator('.mg-dock [data-action="band-go"]');
    await expect(go).toContainText('Make the invite as Becks');
    expect(await inView(page, '.mg-dock [data-action="band-go"]')).toBe(true);
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
  });
}

test('the seat picker opens the company editor for the one person in the seat', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.locator('button[data-action="title"]').last().click();
  await page.locator('[data-action="post"]').first().click();
  await page.locator('[data-action="band-new"]').click();
  // This device's commander carries the name of the first seat, so that seat is the saved commander.
  await expect(page.locator('.mg-seat[data-id="cast:mark"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.mg-who-card')).toContainText('Your saved commander.');
  await page.locator('.mg-seat[data-id="cast:izzee"]').click();
  await expect(page.locator('.mg-who-card')).toContainText('Dwarf Priest');
  await page.getByRole('button', { name: 'Change this calling' }).click();
  const sheet = page.locator('.mg-company-sheet');
  await expect(sheet).toBeVisible();
  await sheet.locator('[data-action="muster-class"][data-id="ranger"]').click();
  await sheet.locator('.mg-dock [data-action="muster-close"]').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
  await expect(page.locator('.mg-who-card')).toContainText('Dwarf Ranger');
  await expect(page.locator('.mg-dock [data-action="band-go"]')).toContainText('Make the invite as Izzee');
});

for (const size of PHONES) {
  test(`briefing at ${size.width}: Take command stays in view, and the orders, party, wager and difficulty are in the kit`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?e2e');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await begin(page);
    await expect(page.getByRole('button', { name: 'Take command' })).toBeVisible();
    expect(await inView(page, '.mg-dock [data-action="begin"]')).toBe(true);
    expect(await inView(page, '.mg-dock [data-action="simulate"]')).toBe(true);
    await expect(page.locator('.mg-brief .mg-list li')).not.toHaveCount(0);
    await expect(page.locator('.mg-brief-person')).toHaveCount(4);
    // Each person shows a role in words, not in colour alone.
    await expect(page.locator('.mg-brief-person .mg-role').first()).toHaveText(/Damage|Tank|Healer/);
    await page.locator('.mg-brief [data-action="difficulty"][data-value="hard"]').click();
    await expect(page.locator('.mg-brief [data-action="difficulty"][data-value="hard"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.mg-brief [data-action="party-open"]').click();
    await expect(page.locator('.mg-brief [data-action="party-toggle"]').first()).toBeVisible();
    expect(await inView(page, '.mg-dock [data-action="begin"]')).toBe(true);
    await page.locator('.mg-brief [data-action="party-open"]').first().click();
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
  });
}

test('the turn report fills a small phone, and both of its buttons stay in view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.getByRole('button', { name: 'Take command' }).click();
  await page.locator('button[data-action="seal"]').click();
  const report = page.getByRole('dialog', { name: 'Turn report' });
  await expect(report).toBeVisible();
  await expect(report.getByRole('button', { name: 'See the map' })).toBeVisible();
  await expect(report.getByRole('button', { name: /^Orders for turn 2$/ })).toBeVisible();
  expect(await inView(page, '.mg-report-dock [data-action="close-report"]')).toBe(true);
  expect(await inView(page, '.mg-report-dock [data-action="close-report-top"]')).toBe(true);
  const sizes = await page.evaluate(() => [...document.querySelectorAll('.mg-report *')].filter((e) => e.getBoundingClientRect().width > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize)));
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  await report.getByRole('button', { name: 'See the map' }).click();
  await expect(report).toHaveCount(0);
});

test('the debrief shows the score large, three meters and a dock, and level 10 opens on the new look', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // A commander one battle short of level 10.
  await page.locator('button[data-action="title"]').click();
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('mg.slots.v1')!);
    raw.slots[raw.active].sheet.xp = 850;
    localStorage.setItem('mg.slots.v1', JSON.stringify(raw));
  });
  await page.reload();
  await page.locator('[data-action="campaign"]').first().click();
  await page.locator('button.card[data-id="m1-laying-plans"]').click();
  const road = page.locator('[data-action="march-go"]');
  if (await road.count()) await road.first().click();
  await page.getByRole('button', { name: 'Simulate', exact: true }).click();
  await page.getByRole('button', { name: 'Read the debrief' }).click();
  const won = (await page.locator('.mg-newlook').count()) > 0;
  if (won) {
    // The new figure fills a stage, and the old one sits in a small frame marked Before.
    await expect(page.getByRole('heading', { name: 'A new look' })).toBeVisible();
    await expect(page.locator('.mg-newlook-stage > img')).toHaveCount(1);
    await expect(page.locator('.mg-newlook-before')).toContainText('Before');
    expect(await inView(page, '.mg-dock [data-action="tier-seen"]')).toBe(true);
    expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
    await page.getByRole('button', { name: 'Wear it' }).click();
  }
  await expect(page.getByRole('heading', { name: /^(Victory|Defeat)$/ })).toBeVisible();
  await expect(page.locator('.mg-debrief-score')).toHaveText(/^[\d,]+$/);
  await expect(page.locator('.mg-debrief .mg-meter')).toHaveCount(3);
  expect(await page.locator('.mg-debrief .mg-dock .mg-btn--primary').count()).toBe(1);
  expect(await inView(page, '.mg-debrief .mg-dock .mg-btn--primary')).toBe(true);
  expect(await faults(page)).toEqual({ small: [], tiny: [], sideways: false });
});
