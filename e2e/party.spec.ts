import { expect, test } from '@playwright/test';
import { begin } from './start';

test('the tutorial runs without a commander and gives no score', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /The drill yard/ }).click();
  await expect(page.getByRole('heading', { name: 'The Drill Yard' })).toBeVisible();
  // The first briefing a new player sees shows the drill yard itself.
  await expect(page.locator('.dispatch-art.place-art')).toHaveAttribute('src', /place-tutorial/);
  await expect(page.locator('.dispatch-art.place-art')).toHaveAttribute('alt', /^The drill yard in morning light/);
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.getByText(/Lesson one: sealed orders/)).toBeVisible();
  await page.locator('button[data-action="seal"]').click();
  await page.locator('button[data-action="close-report"]').click();
  await expect(page.getByText(/Lesson two: abilities and cooldowns/)).toBeVisible();
  // Leaving the drill stores nothing: no commander, no battle to continue.
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: /^Begin/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Continue battle/ })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('mg.scores.v2'))).toBeNull();
  expect(errors).toEqual([]);
});

test('the party is chosen before a mission, with a warning when a role is missing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // The opening beat greets a new commander once.
  await expect(page.getByText(/Sit down, Mark/)).toBeVisible();
  await expect(page.locator('.party-line')).toHaveAttribute('aria-label', 'Mark (damage), Jus, Ety, Kenny');
  await expect(page.locator('.mg-brief-person')).toHaveCount(4);

  await page.getByRole('button', { name: 'Change party' }).click();
  await page.locator('button[data-action="party-toggle"][data-id="kenny"]').click();
  await expect(page.getByText('Choose 1 more to march.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Take command' })).toBeDisabled();
  // Maren has yet to join a new save: she comes once the second mission is won.
  await expect(page.locator('button[data-action="party-toggle"][data-id="maren"]')).toHaveCount(0);
  await page.locator('button[data-action="party-toggle"][data-id="becks"]').click();
  await expect(page.getByText(/this party has no healer\. You may still march/)).toBeVisible();
  // Three companions fill the mission's places. More may still be added, up to ten in all.
  await expect(page.locator('button[data-action="party-toggle"][data-id="izzee"]')).toBeEnabled();
  await expect(page.locator('.party-count')).toHaveText('4 of 10 march.');
  await page.getByRole('button', { name: 'Take command' }).click();

  await expect(page.locator('.orders-list')).toContainText('Becks');
  await expect(page.locator('.orders-list')).not.toContainText('Kenny');
  // The choice survives a reload, in the saved battle and for the next mission.
  await page.reload();
  await page.getByRole('button', { name: /Continue battle/ }).click();
  await expect(page.locator('.orders-list')).toContainText('Becks');
  expect(errors).toEqual([]);
});

test('a companion joins after a mission is won, and a mount comes with a level', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e&art=on');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // A commander of level 5 is due the first mount the peoples breed. It comes at the end of the next battle, won or lost.
  await page.evaluate(() => (window as unknown as { __mg: { grantXp: (n: number) => void } }).__mg.grantXp(400));
  let won = false;
  for (let tries = 0; tries < 5 && !won; tries++) {
    await page.getByRole('button', { name: 'Simulate', exact: true }).click();
    await page.getByRole('button', { name: 'Read the debrief' }).click();
    await expect(page.getByRole('heading', { name: /^(Victory|Defeat)$/ })).toBeVisible();
    if (tries === 0) {
      // The battle's own experience may carry the commander past a second mount's level, so the first card is the one checked.
      const bred = page.locator('.rare-mount.bred').first();
      await expect(bred).toContainText('A mount for level 5: Valley Charger');
      await expect(bred).toContainText('Bred by the Human people.');
      await expect(bred).toContainText('It is saddled and ready.');
      await expect(bred.locator('img')).toHaveAttribute('alt', /dapple-grey warhorse/);
    }
    won = (await page.getByRole('heading', { name: 'Victory', exact: true }).count()) > 0;
    if (!won) {
      await expect(page.locator('.rare-mount.joined')).toHaveCount(0);
      await page.locator('button[data-action="retry"]').first().click();
    }
  }
  expect(won).toBe(true);
  // The first win of the first mission brings Brannoc, in a painting of his own people.
  const joined = page.locator('.rare-mount.joined');
  await expect(joined).toHaveCount(1);
  await expect(joined).toContainText('Brannoc joins the company');
  await expect(joined).toContainText('Forgeborn Warden, Controller, Gatekeeper.');
  await expect(joined.locator('img')).toHaveAttribute('src', /forgeborn-warden-m-t1/);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mg.slots.v1')!).slots[0]);
  expect(save.gear['valley-charger']).toBe(1);
  expect(save.sheet.kit.mount).toEqual({ id: 'valley-charger', tier: 1 });

  // He can march from the next battle on, and the picker names who comes next.
  await page.locator('button[data-action="title"]').last().click();
  await page.getByRole('button', { name: 'Campaign map' }).click();
  await page.locator('button.card[data-id="m1-laying-plans"]').click();
  await page.locator('button[data-action="party-open"]').click();
  await expect(page.locator('button[data-action="party-toggle"][data-id="brannoc"]')).toBeVisible();
  await expect(page.locator('button[data-action="party-toggle"][data-id="maren"]')).toHaveCount(0);
  await expect(page.locator('.party-next')).toHaveText('Next to join: Maren, once you win The Beacon at Saltmarsh.');
  // Winning the same mission again brings no one twice: the stable lists the charger as held.
  await page.locator('button[data-action="title"]').last().click();
  await page.getByRole('button', { name: 'Your sheet' }).click();
  const stable = page.locator('.bred-stable');
  await expect(stable.locator('li')).toHaveCount(8);
  await expect(stable.locator('li.held').first()).toContainText('Valley Charger');
  await expect(stable.locator('li.held').first()).toContainText('In your stable.');
  await expect(stable.getByText('Yours at level 16.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the Hall of Commanders lists a recorded win and filters by class', async ({ page }) => {
  await page.goto('/?e2e');
  await page.evaluate(() => {
    const entry = (name: string, className: string, total: number) => ({ missionId: 'm1-laying-plans', difficulty: 'normal', total, seed: 7, rulesVersion: 3, log: [], name, race: 'human', className, specialisation: null, level: 2, date: '2026-12-05T00:00:00.000Z' });
    localStorage.setItem('mg.scores.v2', JSON.stringify([entry('Mark', 'wizard', 820), entry('Brak', 'warrior', 990), { junk: '<img src=x onerror=alert(1)>' }]));
    localStorage.setItem('mg.seenDedication.v1', 'true');
  });
  await page.reload();
  await page.getByRole('button', { name: 'Hall of Commanders' }).click();
  await expect(page.locator('.hall-table').first()).toContainText('Brak');
  await expect(page.locator('.hall-table').first()).toContainText('990');
  await page.getByRole('button', { name: 'Wizard', exact: true }).click();
  await expect(page.locator('.hall-table').first()).toContainText('Mark');
  await expect(page.locator('.hall-table').first()).not.toContainText('Brak');
  // The junk entry injected no image. The only picture is the small crop of Mark's own portrait beside his score.
  await expect(page.locator('img:not(.picture img)')).toHaveCount(0);
  await expect(page.locator('.hall-table .picture.hall-face img')).toHaveCount(1);
  await expect(page.locator('.hall-table .picture.hall-face img')).toHaveAttribute('alt', /novice wizard/);
});

test('a party of up to ten marches, fights and survives a reload', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 360, height: 640 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  // A new company is seven strong. The closed panel says more may march.
  await expect(page.locator('.party-more')).toHaveText('Up to 10 may march. Press Change to add companions.');
  // Three wins bring three more companions, so the roster is ten.
  await page.evaluate(() => (window as unknown as { __mg: { won: (ids: string[]) => void } }).__mg.won(['m1-laying-plans', 'm2-attack-by-stratagem', 'm3-weak-points-and-strong']));
  await page.reload();
  await page.locator('[data-action="mission"]').first().click();
  await page.getByRole('button', { name: /^March/ }).click();
  await expect(page.locator('.mg-brief-person')).toHaveCount(4);

  await page.getByRole('button', { name: 'Change party' }).click();
  const cards = page.locator('button[data-action="party-toggle"]');
  await expect(cards).toHaveCount(10);
  for (let i = 0; i < 10; i++) {
    const card = cards.nth(i);
    if ((await card.getAttribute('aria-pressed')) === 'false' && (await card.isEnabled())) await card.click();
  }
  // Nine companions and the commander make ten. The one card left is locked.
  await expect(page.locator('.party-count')).toHaveText('10 of 10 march.');
  await expect(page.locator('button[data-action="party-toggle"][aria-pressed="true"]')).toHaveCount(9);
  await expect(page.locator('button[data-action="party-toggle"][aria-pressed="false"]')).toBeDisabled();
  await expect(page.locator('.mg-brief-person')).toHaveCount(10);
  await expect(page.locator('.party-more')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

  await page.locator('[data-action="choice-pick"]').first().click();
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('button[data-action="seal"]')).toContainText('0 of 10 have orders');
  for (const name of ['Mark', 'Jus', 'Ety', 'Kenny', 'Becks', 'Izzee', 'Basher', 'Maren', 'Brannoc']) await expect(page.locator('.orders-list')).toContainText(name);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // One turn fought by all ten, then a reload brings the same ten back.
  await page.evaluate(() => (window as unknown as { __mg: { sealWithBot(): void } }).__mg.sealWithBot());
  await page.locator('button[data-action="close-report"]').click();
  await page.reload();
  await page.getByRole('button', { name: /Continue battle/ }).click();
  await expect(page.locator('.orders-list')).toContainText('Brannoc');
  await expect(page.locator('.orders-list')).toContainText('Maren');
  expect(errors).toEqual([]);
});
