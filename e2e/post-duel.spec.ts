import { expect, test, type Page } from '@playwright/test';

const watch = (page: Page, errors: string[]): void => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};
const link = (page: Page): Promise<string> => page.locator('#post-link').inputValue();
const sealWithBot = (page: Page): Promise<void> => page.evaluate(() => (window as unknown as { __mg: { sealWithBot: () => void } }).__mg.sealWithBot());
const e2e = (url: string): string => url.replace('/#', '/?e2e#');

test('a duel by post: two devices trade links until one commander holds the green', async ({ browser }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  watch(a, errors);
  watch(b, errors);

  // The challenger picks a party and gets a link.
  await a.goto('/?e2e');
  await a.getByRole('button', { name: 'Continue', exact: true }).click();
  await a.getByRole('button', { name: /^Play together/ }).click();
  await a.getByRole('button', { name: 'Challenge someone to a duel' }).click();
  await expect(a.getByRole('heading', { name: 'A duel by post' })).toBeVisible();
  await a.getByRole('button', { name: 'Seal the challenge' }).click();
  await expect(a.getByRole('heading', { name: "Player One's challenge to a duel" })).toBeVisible();
  const challenge = await link(a);
  expect(challenge).toContain('#p=MGP1.');

  // The rival opens it on another device, picks a party and seals the first turn.
  await b.goto(e2e(challenge));
  await expect(b.getByRole('heading', { name: 'Player One challenges you to a duel' })).toBeVisible();
  await b.locator('button[data-action="duel-hero"][data-id="ready:titan"]').click();
  await b.getByRole('button', { name: 'Take the field' }).click();
  await expect(b.getByText("Player Two's orders")).toBeVisible();
  await expect(b.getByText('Seal your orders for turn 1. The game then gives you a link to send to Player One.')).toBeVisible();
  await b.locator('button[data-action="seal"]').click();
  await expect(b.getByRole('heading', { name: 'Sealed orders for turn 1, for Player One' })).toBeVisible();
  let next = await link(b);

  // A player who opens their own code is told to wait.
  await b.locator('#post-in').fill(next);
  await b.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(b.getByText(/^That is the code you sent\./)).toBeVisible();

  // The challenger answers turn 1 and reads the report. The rival's sealed orders were never on show.
  await a.goto(e2e(next));
  await expect(a.getByText("Player Two's orders for this turn are sealed and waiting. Seal yours and the turn resolves here.")).toBeVisible();
  await a.locator('button[data-action="seal"]').click();
  await expect(a.getByRole('dialog', { name: 'Turn report' })).toContainText('Commander: Player One');
  await a.locator('button[data-action="close-report"]').click();
  await expect(a.getByText('Seal your orders for turn 2. The game then gives you a link to send to Player Two.')).toBeVisible();
  await a.setViewportSize({ width: 360, height: 740 });
  expect(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await a.locator('button[data-action="seal"]').click();
  next = await link(a);

  // From here the bot seals for both, link by link, until the duel ends.
  let turn: Page = b;
  let ended = false;
  for (let i = 0; i < 60 && !ended; i++) {
    await turn.goto(e2e(next));
    const report = turn.locator('button[data-action="close-report"]');
    if (await report.count()) await report.click();
    await sealWithBot(turn);
    await turn.locator('button[data-action="close-report"]').click();
    if (await turn.getByText('A duel by post.').count()) {
      ended = true;
      await expect(turn.getByRole('heading', { name: /holds the green|The duel is drawn/ })).toBeVisible();
      await turn.locator('button[data-action="post-result"]').click();
      next = await link(turn);
      break;
    }
    await sealWithBot(turn);
    next = await link(turn);
    turn = turn === a ? b : a;
  }
  expect(ended).toBe(true);

  // The other device opens the result: the last report, then the same headline.
  const other = turn === a ? b : a;
  await other.goto(e2e(next));
  await other.locator('button[data-action="close-report"]').click();
  await expect(other.getByRole('heading', { name: /holds the green|The duel is drawn/ })).toBeVisible();
  await expect(other.locator('button[data-action="post-result"]')).toHaveCount(0);
  expect(next.length).toBeLessThan(9000);
  expect(errors).toEqual([]);
});

test('co-op by post: each player commands a commander and one companion', async ({ browser }) => {
  const errors: string[] = [];
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  watch(a, errors);
  watch(b, errors);

  await a.goto('/?e2e');
  await a.getByRole('button', { name: 'Continue', exact: true }).click();
  await a.getByRole('button', { name: /^Play together/ }).click();
  await a.getByRole('button', { name: 'Share a command in co-op' }).click();
  await expect(a.getByRole('heading', { name: 'Co-op by post' })).toBeVisible();
  await a.getByRole('button', { name: 'Make the link' }).click();
  const call = await link(a);

  await b.goto(e2e(call));
  await expect(b.getByRole('heading', { name: 'Player One asks you to share a command' })).toBeVisible();
  await b.getByRole('button', { name: 'Take the field' }).click();
  // Four in the party. Two answer to this player, and two to the partner.
  const orders = b.locator('.orders-list li');
  await expect(orders).toHaveCount(4);
  await expect(b.locator('.orders-list li', { hasText: "under Player One's command" })).toHaveCount(2);
  // A tap on the partner's commander inspects it and selects nothing.
  await b.locator('[data-unit]').first().click();
  await expect(b.locator('.orders-list li', { hasText: 'braces (no order)' })).toHaveCount(2);
  await sealWithBot(b);
  await expect(b.getByRole('heading', { name: 'Sealed orders for turn 1, for Player One' })).toBeVisible();
  const first = await link(b);

  await a.goto(e2e(first));
  await expect(a.locator('.orders-list li', { hasText: "under Player Two's command" })).toHaveCount(2);
  await sealWithBot(a);
  await expect(a.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
  await a.locator('button[data-action="close-report"]').click();
  await expect(a.locator('.turn')).toContainText('Turn 2 of');
  await a.setViewportSize({ width: 360, height: 740 });
  expect(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
