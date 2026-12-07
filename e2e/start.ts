import type { Page } from '@playwright/test';

/**
 * A new game: nothing is chosen for the commander or the family, so every test that needs a save picks as a player would.
 * The default company is close to the old ready-made one: Jus a warden who holds the front, Ety a ranger, Kenny and Izzee healers, Becks a warrior, Matt a paladin.
 * Each name here is a painted figure. A figure stands for the people and the class it paints.
 */
export const COMPANY: Record<string, string> = { justine: 'ally', ethan: 'jus', matt: 'paladin', becks: 'becks', izzee: 'izzee', kenny: 'izzee' };

export const FIGURES: Record<string, { raceId: string; classId: string }> = {
  mark: { raceId: 'human', classId: 'wizard' },
  jus: { raceId: 'elf', classId: 'ranger' },
  ety: { raceId: 'human', classId: 'warrior' },
  ally: { raceId: 'starborn', classId: 'warden' },
  becks: { raceId: 'human', classId: 'berserker' },
  izzee: { raceId: 'dwarf', classId: 'priest' },
  kenny: { raceId: 'forgeborn', classId: 'titan' },
  spellcaster: { raceId: 'starborn', classId: 'spellcaster' },
  witchdoctor: { raceId: 'dwarf', classId: 'witch-doctor' },
  warlock: { raceId: 'elf', classId: 'warlock' },
  cleric: { raceId: 'human', classId: 'cleric' },
  druid: { raceId: 'orc', classId: 'druid' },
  rogue: { raceId: 'dark-elf', classId: 'rogue' },
  paladin: { raceId: 'dragonborn', classId: 'paladin' },
  monk: { raceId: 'human', classId: 'monk' },
};

/** Pick a people, a class and the first specialisation for one of the family. Opens the row if it is closed. */
export async function choose(page: Page, who: string, look: string): Promise<void> {
  const f = FIGURES[look]!;
  const race = page.locator(`[data-action="muster-race"][data-who="${who}"][data-id="${f.raceId}"]`);
  if (!(await race.count())) await page.locator(`[data-action="muster-open"][data-id="${who}"]`).click();
  await race.click();
  await page.locator(`[data-action="muster-class"][data-who="${who}"][data-id="${f.classId}"]`).click();
  await page.locator(`[data-action="muster-spec"][data-who="${who}"]`).first().click();
}

/** Choose for each family member on the company screen, then march. */
export async function muster(page: Page, company: Record<string, string> = COMPANY): Promise<void> {
  for (const [who, look] of Object.entries(company)) await choose(page, who, look);
  await page.locator('[data-action="muster-go"]').click();
}

/** From the title with no save to the first briefing: a figure and a specialisation for the commander, then a calling for each of the family. */
export async function begin(page: Page, look = 'mark', company: Record<string, string> = COMPANY): Promise<void> {
  await page.locator('[data-action="quick-start"]').click();
  await page.locator(`[data-action="pick-look"][data-id="${look}"]`).click();
  // A new class keeps the people already picked, so the figure's own people is picked too.
  await page.locator(`[data-action="pick-race"][data-id="${FIGURES[look]!.raceId}"]`).click();
  await page.locator('[data-action="pick-spec"]').first().click();
  await page.locator('[data-action="pick-go"]').click();
  await muster(page, company);
}

/** Difficulty is set in Settings and on a briefing. From the home screen: set it and come back. */
export async function difficulty(page: Page, value: 'easy' | 'normal' | 'hard'): Promise<void> {
  await page.locator('[data-action="settings"]').click();
  await page.locator(`button[data-action="difficulty"][data-value="${value}"]`).click();
  await page.locator('button[data-action="title"]').last().click();
}

/** Skirmish, Dungeons and the Weekly Dispatch sit behind More battles once a commander is chosen. */
export async function more(page: Page, action: 'skirmish' | 'dungeons' | 'dispatch'): Promise<void> {
  await page.locator('.mg-tile[data-action="more"]').click();
  await page.locator(`.mg-row[data-action="${action}"]`).click();
}
