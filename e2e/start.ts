import type { Page } from '@playwright/test';

/**
 * A new game: nothing is chosen for the commander or the family, so every test that needs a save picks as a player would.
 * The default company is close to the old ready-made one: Jus a warden who holds the front, Ety a ranger, Kenny and Izzee healers, Becks a warrior.
 */
export const COMPANY: Record<string, string> = { justine: 'ally', ethan: 'jus', kenny: 'izzee', becks: 'becks', izzee: 'izzee' };

/** Pick a painted figure for each family member on the company screen, then march. */
export async function muster(page: Page, company: Record<string, string> = COMPANY): Promise<void> {
  for (const [who, look] of Object.entries(company)) {
    const card = page.locator(`[data-action="muster-pick"][data-who="${who}"][data-id="${look}"]`);
    if (!(await card.count())) await page.locator(`[data-action="muster-open"][data-id="${who}"]`).click();
    await card.click();
  }
  await page.locator('[data-action="muster-go"]').click();
}

/** From the title with no save to the first briefing: a figure for the commander, then one for each of the family. */
export async function begin(page: Page, look = 'mark', company: Record<string, string> = COMPANY): Promise<void> {
  await page.locator('[data-action="quick-start"]').click();
  await page.locator(`[data-action="pick-look"][data-id="${look}"]`).click();
  await page.locator('[data-action="pick-go"]').click();
  await muster(page, company);
}
