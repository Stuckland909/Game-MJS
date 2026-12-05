import { expect, test } from '@playwright/test';

interface Order { unitId: string; path: { q: number; r: number }[]; abilityId?: string; targetId?: string }

test('a player wins mission 1 through the interface', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.getByRole('button', { name: 'Take command' }).click();

  for (let turn = 1; turn <= 16; turn++) {
    if (await page.getByRole('heading', { name: /Victory|Defeat/ }).isVisible()) break;
    const orders = await page.evaluate(() => (window as unknown as { __mg: { botOrders: () => Order[] } }).__mg.botOrders());
    for (const o of orders) {
      await page.locator(`g.unit[data-unit="${o.unitId}"]:not([opacity])`).first().click({ force: true });
      const ability = o.abilityId ? page.locator(`button[data-action="select-ability"][data-id="${o.abilityId}"]`) : null;
      if (ability && (await ability.isEnabled())) await ability.click();
      const end = o.path[o.path.length - 1];
      if (end) await page.locator(`[data-hex="${end.q},${end.r}"]`).click({ force: true });
      // The bot sees through fog. A player cannot target what is hidden, so skip those.
      const target = page.locator(`g.unit[data-unit="${o.targetId}"]:not([opacity])`);
      if (o.targetId && o.targetId !== o.unitId && (await target.count())) await target.first().click({ force: true });
      const close = page.locator('[data-action="deselect"]');
      if (await close.count()) await close.click();
    }
    await page.locator('button[data-action="seal"]').click();
    await expect(page.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
    await page.locator('button[data-action="close-report"]').click();
  }
  await expect(page.getByRole('heading', { name: 'Victory' })).toBeVisible();
  // A first win is worth three levels and earns the mission's title.
  await expect(page.getByText(/rises from level 1 to level 4/)).toBeVisible();
  await expect(page.getByText('Mark the Prepared').first()).toBeVisible();
  // The win offers three pieces of gear, each with a tier and a rating. One is taken.
  await expect(page.getByRole('heading', { name: 'Spoils: take one of three' })).toBeVisible();
  const spoils = page.locator('button[data-action="spoils-take"]');
  await expect(spoils).toHaveCount(3);
  await expect(spoils.first().locator('.tier')).toContainText('rating');
  await expect(page.getByText(/Dropped gear/).first()).toBeVisible();
  await spoils.first().click();
  await expect(spoils).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose a talent' }).click();
  // The piece taken sits in the kit, already in use.
  await expect(page.locator('.kit button[data-action="kit-wear"][aria-pressed="true"]').first()).toBeVisible();
  await page.locator('button[data-action="talent"][data-id="quick-mind"]').click();
  await expect(page.getByText('Level 3: Quick Mind.')).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Human Wizard, level 4/)).toBeVisible();
  // The win is on the board, and the earned title can be chosen on the sheet.
  await page.getByRole('button', { name: 'Hall of Commanders' }).click();
  await expect(page.locator('.hall-table').first()).toContainText('Mark');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  await expect(page.locator('button[data-action="title-pick"]').first()).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});
