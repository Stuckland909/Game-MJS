import LZString from 'lz-string';
import { z } from 'zod';
import { LEVEL_CAP, XP_PER_LEVEL, levelOf, sheetSchema, validateSheet, type GameData, type Sheet } from './character';
import { battleSaveSchema } from './schemas';
import type { Difficulty } from './types';

export const SAVE_VERSION = 1;
export const SLOT_COUNT = 3;
export const CODE_PREFIX = 'MG1.';
const MAX_CODE_LENGTH = 40_000;

export const XP_FIRST_WIN = 300;
export const XP_REPEAT_WIN = 100;
export const XP_DEFEAT = 40;

const difficulty = z.enum(['easy', 'normal', 'hard']);

export const profileSchema = z.object({
  v: z.literal(SAVE_VERSION),
  sheet: sheetSchema,
  /** Best result per mission. */
  wins: z.record(z.string().max(40), z.object({ best: z.number().int().min(0).max(4000), difficulty, turns: z.number().int().min(0).max(60) })),
  titles: z.array(z.string().max(40)).max(60),
  letterSeen: z.boolean(),
  battle: battleSaveSchema.optional(),
  updated: z.number().int().nonnegative(),
});
export type Profile = z.infer<typeof profileSchema>;

export const slotsSchema = z.object({
  v: z.literal(SAVE_VERSION),
  active: z.number().int().min(0).max(SLOT_COUNT - 1),
  slots: z.array(profileSchema.nullable()).length(SLOT_COUNT),
});
export type Slots = z.infer<typeof slotsSchema>;

export function emptySlots(): Slots {
  return { v: SAVE_VERSION, active: 0, slots: Array.from({ length: SLOT_COUNT }, () => null) };
}

export function newProfile(sheet: Sheet, now: number): Profile {
  return { v: SAVE_VERSION, sheet, wins: {}, titles: [], letterSeen: false, updated: Math.floor(now) };
}

/** Read stored slots. Anything that fails the schema or the game rules is dropped, slot by slot. */
export function parseSlots(data: GameData, raw: unknown): Slots {
  const out = emptySlots();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as { active?: unknown; slots?: unknown };
  if (Array.isArray(r.slots)) {
    r.slots.slice(0, SLOT_COUNT).forEach((s, i) => {
      const p = profileSchema.safeParse(s);
      if (p.success && validateSheet(data, p.data.sheet).length === 0) out.slots[i] = p.data;
    });
  }
  if (typeof r.active === 'number' && Number.isInteger(r.active) && r.active >= 0 && r.active < SLOT_COUNT) out.active = r.active;
  return out;
}

export interface XpAward {
  gained: number;
  before: number;
  after: number;
  firstWin: boolean;
}

/** Record a finished battle on a profile: experience, best score and the title earned. Returns a new profile. */
export function recordResult(
  profile: Profile,
  result: { missionId: string; honour: string; won: boolean; total: number; difficulty: Difficulty; turns: number },
  now: number,
): { profile: Profile; xp: XpAward } {
  const prior = profile.wins[result.missionId];
  const firstWin = result.won && !prior;
  const gained = result.won ? (firstWin ? XP_FIRST_WIN : XP_REPEAT_WIN) : XP_DEFEAT;
  const before = levelOf(profile.sheet);
  const xp = Math.min((LEVEL_CAP - 1) * XP_PER_LEVEL, profile.sheet.xp + gained);
  const sheet: Sheet = { ...profile.sheet, xp };
  const wins = { ...profile.wins };
  if (result.won && (!prior || result.total > prior.best)) wins[result.missionId] = { best: result.total, difficulty: result.difficulty, turns: result.turns };
  const titles = result.won && !profile.titles.includes(result.honour) ? [...profile.titles, result.honour] : profile.titles;
  const next: Profile = { ...profile, sheet, wins, titles, updated: Math.floor(now) };
  delete next.battle;
  return { profile: next, xp: { gained: xp - profile.sheet.xp, before, after: levelOf(sheet), firstWin } };
}

/** Pack a profile into a text code for moving between devices. */
export function encodeProfile(profile: Profile): string {
  return CODE_PREFIX + LZString.compressToEncodedURIComponent(JSON.stringify(profile));
}

export type DecodeResult = { ok: true; profile: Profile } | { ok: false; error: string };

/** Unpack a save code. The payload is untrusted: it must pass the schema and the game's own rules. */
export function decodeProfile(data: GameData, missionIds: string[], code: string): DecodeResult {
  const text = code.replace(/\s+/g, '');
  if (!text.startsWith(CODE_PREFIX)) return { ok: false, error: 'That does not look like a save code. A code starts with MG1.' };
  if (text.length > MAX_CODE_LENGTH) return { ok: false, error: 'That code is too long to be a save code.' };
  let parsed: unknown;
  try {
    const json = LZString.decompressFromEncodedURIComponent(text.slice(CODE_PREFIX.length));
    if (!json || json.length > 400_000) return { ok: false, error: 'The code is damaged. Copy it again in full.' };
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: 'The code is damaged. Copy it again in full.' };
  }
  const result = profileSchema.safeParse(parsed);
  if (!result.success) return { ok: false, error: 'The code does not hold a valid save.' };
  const profile = result.data;
  const problems = validateSheet(data, profile.sheet);
  if (problems.length) return { ok: false, error: `The character in that code breaks the rules: ${problems[0]}` };
  if (profile.battle && !missionIds.includes(profile.battle.missionId)) delete profile.battle;
  return { ok: true, profile };
}
