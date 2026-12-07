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
  await page.locator('button[data-action="party-toggle"][data-id="maren"]').click();
  await expect(page.getByText(/this party has no healer\. You may still march/)).toBeVisible();
  // A full party locks the remaining cards.
  await expect(page.locator('button[data-action="party-toggle"][data-id="osric"]')).toBeDisabled();
  await page.getByRole('button', { name: 'Take command' }).click();

  await expect(page.locator('.orders-list')).toContainText('Maren');
  await expect(page.locator('.orders-list')).not.toContainText('Kenny');
  // The choice survives a reload, in the saved battle and for the next mission.
  await page.reload();
  await page.getByRole('button', { name: /Continue battle/ }).click();
  await expect(page.locator('.orders-list')).toContainText('Maren');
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
