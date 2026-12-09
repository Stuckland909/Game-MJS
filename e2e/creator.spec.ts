import { expect, test } from '@playwright/test';
import { begin, muster } from './start';

test('create a commander, then move it to another device with a save code', async ({ page, browser }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('[data-action="quick-start"]').click();
  // The long way round is offered beside the path and the name.
  await page.locator('[data-action="pick-next"]').click();
  await page.getByRole('button', { name: 'Build a commander step by step' }).click();

  // Step 1: the name is cleaned as it is typed, so markup never reaches the page.
  await page.locator('#cr-name').fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('#cr-name')).toHaveValue('img srcx onerrora');
  await page.locator('#cr-name').fill('');
  await expect(page.locator('button[data-action="cr-next"]')).toBeDisabled();
  await page.locator('#cr-name').fill('Markus');
  const next = page.locator('button[data-action="cr-next"]');
  await next.click();

  // Step 2: an Elf has no free points to place.
  await page.locator('button[data-action="cr-race"][data-id="elf"]').click();
  await expect(page.getByText(/free points/)).toHaveCount(0);
  await next.click();

  // Step 3: unfinished classes are locked behind the expansion card.
  await expect(page.locator('button[data-action="cr-class"]')).toHaveCount(15);
  await expect(page.locator('button[data-action="cr-class"][data-id="spellcaster"]')).toBeEnabled();
  // The specialisation is declared here, and none is chosen for the player.
  await expect(next).toBeDisabled();
  await expect(page.locator('button[data-action="cr-path"][aria-pressed="true"]')).toHaveCount(0);
  await page.locator('button[data-action="cr-path"][data-id="elemental"]').click();
  await next.click();

  // Step 4: points cannot be overspent.
  await expect(page.getByText('Points left: 0')).toBeVisible();
  await expect(page.locator('button[data-action="cr-stat"][data-id="int"][data-dir="up"]')).toBeDisabled();
  await page.locator('button[data-action="cr-stat"][data-id="spi"][data-dir="down"]').click();
  await expect(page.getByText('Points left: 1')).toBeVisible();
  await page.locator('button[data-action="cr-stat"][data-id="agi"][data-dir="up"]').click();
  await next.click();

  // Step 5: exactly two traits.
  await page.locator('button[data-action="cr-trait"][data-id="fighting-fit"]').click();
  await expect(page.getByText('Chosen: 2 of 2')).toBeVisible();
  await expect(page.locator('button[data-action="cr-trait"][aria-pressed="true"]')).toHaveCount(2);
  await next.click();

  // Step 6: background.
  await page.locator('button[data-action="cr-background"][data-id="wanderer"]').click();
  await next.click();

  // Step 7: a Wizard is offered cloth, staff and wand, and nothing heavier.
  await expect(page.locator('button[data-action="cr-armour"]')).toHaveCount(2);
  await expect(page.locator('button[data-action="cr-armour"][data-id="plate"]')).toHaveCount(0);
  await expect(page.locator('button[data-action="cr-weapon"]')).toHaveCount(2);
  await expect(page.locator('button[data-action="cr-offhand"][data-id="tome"]')).toBeDisabled();
  await page.locator('button[data-action="cr-weapon"][data-id="wand"]').click();
  await page.locator('button[data-action="cr-offhand"][data-id="tome"]').click();
  await next.click();

  // Step 8: banner.
  await page.locator('button[data-action="cr-colour"][data-id="violet"]').click();
  await page.locator('button[data-action="cr-crest"][data-id="flame"]').click();
  await next.click();

  // A commander built step by step asks the company to choose too, before the title.
  await expect(page.getByRole('heading', { name: 'Your company' })).toBeVisible();
  await muster(page);
  await expect(page.getByText('Elf Wizard, level 1')).toBeVisible();

  // Export the save code.
  await page.locator('[data-action="slots"]').click();
  await page.locator('button[data-action="slot-code"][data-slot="0"]').click();
  const code = await page.locator('textarea.code-box').inputValue();
  expect(code.startsWith('MG1.')).toBe(true);

  // A second device: fresh storage.
  const other = await (await browser.newContext()).newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'Continue', exact: true }).click();
  await other.locator('[data-action="slots"]').click();
  await other.locator('button[data-action="slot-code"][data-slot="2"]').click();
  await other.locator('#code-in').fill('MG1.this-is-not-a-code');
  await other.getByRole('button', { name: 'Load the commander' }).click();
  await expect(other.getByText(/damaged|valid save/)).toBeVisible();
  await other.locator('#code-in').fill(code);
  await other.getByRole('button', { name: 'Load the commander' }).click();
  await expect(other.getByText('Markus is loaded into slot 3.')).toBeVisible();
  await other.getByRole('button', { name: 'Back' }).click();
  await expect(other.getByText('Elf Wizard, level 1')).toBeVisible();
  // The company's callings travel in the save code, so no one is asked twice.
  await expect(other.locator('.mg-tile[data-action="muster"]')).toBeVisible();

  // The loaded commander takes the field under its own banner.
  await other.locator('button[data-action="mission"]').click();
  await other.getByRole('button', { name: 'Take command' }).click();
  await expect(other.locator('g.unit[data-unit="p0"]')).toBeVisible();
  await expect(other.locator('g.unit[data-unit="p0"] [fill="#b58cff"]').first()).toBeVisible();

  expect(errors).toEqual([]);
});

test('a new player picks a figure and a company, then reaches the first battle', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await begin(page);
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.getByRole('button', { name: 'Seal orders' })).toBeVisible();
  // The battle is saved to the slot at once and survives a reload.
  await page.reload();
  await page.getByRole('button', { name: /Continue battle/ }).click();
  await expect(page.getByRole('button', { name: 'Seal orders' })).toBeVisible();
});
