import { expect, test } from '@playwright/test';
import { begin } from './start';

test('a clash can be fought through the commander\'s eyes, one choice a turn, and left at any time', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.getByRole('button', { name: 'Take command' }).click();

  // No enemy is within reach on turn 1, so the offer is a line of text, not a button.
  const offer = page.locator('button[data-action="clash-open"]');
  await expect(offer).toHaveCount(0);
  await expect(page.locator('.clash-offer')).toContainText('First person');

  // The captains close with the enemy.
  for (let i = 0; i < 12 && !(await offer.count()); i++) {
    await page.evaluate(() => (window as unknown as { __mg: { sealWithBot(): void } }).__mg.sealWithBot());
    const close = page.locator('button[data-action="close-report"]');
    if (await close.count()) await close.click();
  }
  await expect(offer).toHaveCount(1);
  const turnText = (): Promise<string> => page.locator('.turn').first().innerText();
  const turn = Number(/Turn (\d+)/.exec(await turnText())![1]);

  // The scene: the enemy in front, its HP, and the commander's choices. No clock runs.
  await offer.click();
  await expect(page.getByRole('heading', { name: "Through the commander's eyes" })).toBeVisible();
  await expect(page.locator('.clash-scene')).toHaveAttribute('aria-label', /Enemy .+ HP\./);
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible();
  await expect(page.getByText('Each choice is one turn. Take as long as you like.')).toBeVisible();
  // The action bar: a slot for each ability and one to hold ground. It opens on a strike that is ready.
  const slots = page.locator('button.clash-slot');
  expect(await slots.count()).toBeGreaterThan(1);
  await expect(page.locator('button.clash-slot[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator('button.clash-use')).toHaveText(/^Use .+ on .+/);
  await page.waitForTimeout(600);
  expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn);

  // The first press on a slot chooses it and tells what it does. No turn passes.
  const hold = page.locator('button.clash-slot.hold');
  await hold.click();
  await expect(hold).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.clash-tip')).toContainText('Brace and let the turn pass.');
  expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn);
  await expect(page.getByRole('heading', { name: 'The last exchange' })).toHaveCount(0);

  // The second press on the same slot uses it. One choice is one turn. The exchange is told in words, and the rest of the report is there to read.
  await hold.click();
  await expect(page.getByRole('heading', { name: 'The last exchange' })).toBeVisible();
  await expect(page.locator('.clash-log li').first()).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toHaveCount(0);
  if (!(await page.getByRole('heading', { name: 'The battle is decided' }).count())) {
    expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn + 1);
    await page.locator('.clash-report summary').click();
    await expect(page.locator('.clash-report ol li').first()).toBeVisible();
  }

  // Stepping back returns to the board, with the battle where the clash left it.
  await page.locator('button[data-action="clash-leave"]').click();
  if (await page.locator('button[data-action="close-report"]').count()) await page.locator('button[data-action="close-report"]').click();
  if (!(await page.getByRole('heading', { name: /Victory|Defeat/ }).count())) {
    await expect(page.locator('button[data-action="seal"]')).toBeVisible();
    // The clash is a view, not a state: a reload resumes the same turn on the board.
    await page.reload();
    await page.locator('button[data-action="continue"]').click();
    expect(Number(/Turn (\d+)/.exec(await turnText())![1])).toBe(turn + 1);
  }
  expect(errors).toEqual([]);
});

type Mg = { sealWithBot(): void };

async function reachClash(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.evaluate(() => window.scrollTo(0, 99999));
  await page.getByRole('button', { name: 'Take command' }).click();
  // A new screen opens at its top, not where the last one was scrolled.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const offer = page.locator('button[data-action="clash-open"]');
  for (let i = 0; i < 12 && !(await offer.count()); i++) {
    await page.evaluate(() => (window as unknown as { __mg: Mg }).__mg.sealWithBot());
    const close = page.locator('button[data-action="close-report"]');
    if (await close.count()) await close.click();
  }
  await expect(offer).toHaveCount(1);
}

test('a redraw of the same screen keeps the scroll, and a new view starts at the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await reachClash(page);
  await page.evaluate(() => window.scrollTo(0, 300));
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(100);
  // Tapping a hex redraws the battle. The map holds still.
  await page.locator('[data-hex]').first().dispatchEvent('click');
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(2);
  // Opening the clash is a new view: the scene is seen from its top.
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.locator('button[data-action="clash-open"]').evaluate((el) => (el as HTMLElement).click());
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('.clash-name')).toBeInViewport();
  // After a pick, the scene and the result of the exchange are both in view.
  const barAt = (await page.locator('.clash-bar').boundingBox())!.y;
  await page.locator('button.clash-use').click();
  await expect(page.locator('.clash-log')).toBeInViewport();
  // While the enemy still stands in front, the bar has not moved, so the next press lands where this one did.
  if (await page.locator('.clash-bar').count()) expect(Math.abs((await page.locator('.clash-bar').boundingBox())!.y - barAt)).toBeLessThan(2);
  await expect(page.locator('.clash-name')).toBeInViewport();
  // Going back to the field starts at the top too.
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.locator('button[data-action="clash-leave"]').first().evaluate((el) => (el as HTMLElement).click());
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('on a phone on its side the clash scene fits the screen and the choices stand beside it', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await reachClash(page);
  await page.locator('button[data-action="clash-open"]').click();
  const scene = (await page.locator('.clash-scene').boundingBox())!;
  expect(scene.y).toBeGreaterThanOrEqual(0);
  expect(scene.y + scene.height).toBeLessThanOrEqual(390);
  const first = (await page.locator('button.clash-slot').first().boundingBox())!;
  expect(first.x).toBeGreaterThan(scene.x + scene.width - 1);
  expect(first.y + 44).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844);
});

test('the action bar answers the keyboard, and turning to another enemy costs no turn', async ({ page }) => {
  await reachClash(page);
  await page.locator('button[data-action="clash-open"]').click();
  const turnOf = async (): Promise<number> => Number(/Turn (\d+)/.exec(await page.locator('.turn').first().innerText())![1]);
  const turn = await turnOf();
  const name = (): Promise<string> => page.locator('.clash-name').innerText();

  // Every slot is a full touch target, and its name is read at 16px or more.
  for (const box of await page.locator('button.clash-slot').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.locator('.clash-slot .name').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);

  // An ability that is not ready can be read and cannot be used.
  const closed = page.locator('button.clash-slot.closed');
  if (await closed.count()) {
    await closed.first().click();
    await expect(page.locator('button.clash-use')).toBeDisabled();
    await closed.first().click();
    expect(await turnOf()).toBe(turn);
  }

  // Turning to another enemy within reach changes who stands in front, and no turn passes.
  const others = page.locator('button.clash-target[aria-pressed="false"]');
  if (await others.count()) {
    const before = await name();
    await others.first().click();
    expect(await name()).not.toBe(before);
    await expect(page.locator('button.clash-target[aria-pressed="true"] strong')).toHaveText(await name());
    expect(await turnOf()).toBe(turn);
    // T turns to the next enemy round the list.
    const facing = await name();
    await page.keyboard.press('t');
    expect(await name()).not.toBe(facing);
    expect(await turnOf()).toBe(turn);
  }

  // A number chooses a slot. The same number again uses it.
  await page.keyboard.press('0');
  await expect(page.locator('button.clash-slot.hold')).toHaveAttribute('aria-pressed', 'true');
  expect(await turnOf()).toBe(turn);
  await page.keyboard.press('0');
  await expect(page.getByRole('heading', { name: 'The last exchange' })).toBeVisible();
  if (!(await page.getByRole('heading', { name: 'The battle is decided' }).count())) expect(await turnOf()).toBe(turn + 1);
});

test('a commander with heals has the party in frames, and aid goes to the friend they turn to', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // A cleric of level 4 takes the first mission.
  await page.evaluate(() => (window as unknown as { __mg: { become: (c: string, l: number) => void } }).__mg.become('cleric', 4));
  await page.goto('/?e2e');
  await page.locator('[data-action="mission"][data-id="m1-laying-plans"]').first().click();
  await page.getByRole('button', { name: 'Take command' }).click();
  const offer = page.locator('button[data-action="clash-open"]');
  for (let i = 0; i < 12 && !(await offer.count()); i++) {
    await page.evaluate(() => (window as unknown as { __mg: Mg }).__mg.sealWithBot());
    const close = page.locator('button[data-action="close-report"]');
    if (await close.count()) await close.click();
  }
  await expect(offer).toHaveCount(1);
  await offer.click();
  const turnOf = async (): Promise<number> => Number(/Turn (\d+)/.exec(await page.locator('.turn').first().innerText())![1]);
  const turn = await turnOf();

  // The party stands in frames, the commander first, and one of them is turned to.
  const friends = page.locator('button.clash-friend');
  expect(await friends.count()).toBeGreaterThan(1);
  await expect(friends.first().locator('.hp')).toContainText(', you');
  await expect(page.locator('button.clash-friend[aria-pressed="true"]')).toHaveCount(1);

  // Turning to another friend costs no turn, and the heals then name that friend.
  const other = page.locator('button.clash-friend[aria-pressed="false"]').last();
  const name = await other.locator('strong').innerText();
  await other.click();
  await expect(page.locator('button.clash-friend[aria-pressed="true"] strong')).toHaveText(name);
  expect(await turnOf()).toBe(turn);
  // An aid that is ready, or out of reach, names the friend. One on cooldown says only when it is ready.
  const aid = page.locator('button.clash-slot.guard[aria-label*="' + name + '"], button.clash-slot.guard[aria-label*="ready in"]');
  expect(await aid.count()).toBeGreaterThan(0);
  await expect(page.locator('button.clash-slot.guard[aria-label*="for yourself"]')).toHaveCount(0);

  // F turns to the next friend round the list, back to the commander.
  await page.keyboard.press('f');
  await expect(page.locator('button.clash-friend[aria-pressed="true"] .hp')).toContainText(', you');
  expect(await turnOf()).toBe(turn);

  // A heal on the commander themselves is always within reach. Two presses use it, and one turn passes.
  const ready = page.locator('button.clash-slot.guard:not(.closed)[aria-label*="yourself"], button.clash-slot.guard:not(.closed)[aria-label*="full health"]');
  // With every heal spent or cooling, holding ground stands in.
  const heal = (await ready.count()) ? ready.first() : page.locator('button.clash-slot.hold');
  await heal.click();
  await expect(page.locator('button.clash-use')).toBeEnabled();
  expect(await turnOf()).toBe(turn);
  await heal.click();
  await expect(page.getByRole('heading', { name: 'The last exchange' })).toBeVisible();
  if (!(await page.getByRole('heading', { name: 'The battle is decided' }).count())) expect(await turnOf()).toBe(turn + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
