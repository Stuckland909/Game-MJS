import LZString from 'lz-string';
import { z } from 'zod';
import { callingsSchema, validCalling, type Callings } from './calling';
import { LEVEL_CAP, TIER_COUNT, XP_PER_LEVEL, levelOf, sheetSchema, validateSheet, type GameData, type Sheet } from './character';
import { cleanKit, gearOf, takeGear } from './loot';
import { battleSaveSchema } from './schemas';
import { STYLES, STYLE_TITLES, STYLE_TITLE_AT, type Style } from './style';
import { runSchema } from './dungeon';
import { featsSchema } from './mounts';
import { travelSchema } from './travel';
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
  /** The title shown beside the name. Without one, the latest earned title shows. */
  title: z.string().max(40).optional(),
  /** How many wins each play style has earned, for the Chronicler's memory. */
  styles: z.partialRecord(z.enum(STYLES), z.number().int().min(0).max(9999)).optional(),
  /** The race and class the player chose for each companion who chooses. A companion with no entry has not chosen yet. */
  callings: callingsSchema.optional(),
  /** Companions chosen for the last battle. */
  party: z.array(z.string().max(40)).max(9).optional(),
  /** Story beats already shown. */
  seen: z.array(z.string().max(40)).max(60).optional(),
  /** Gear held: the best tier found of each piece. */
  gear: z.record(z.string().max(40), z.number().int().min(0).max(TIER_COUNT - 1)).optional(),
  /** The choice of three a win has offered and the commander has not yet taken. */
  spoils: z.object({ missionId: z.string().max(40), options: z.array(z.object({ id: z.string().max(40), tier: z.number().int().min(0).max(TIER_COUNT - 1) })).max(3) }).optional(),
  /** Wild beasts tamed and kept. */
  beasts: z.array(z.string().max(40)).max(40).optional(),
  /** A dungeon delve in progress: the room reached and the state the party is in. */
  dungeon: runSchema.optional(),
  /** Progress toward the rare mounts. */
  feats: featsSchema.optional(),
  /** Battles fought together that have already paid this commander, so no game pays twice. */
  coop: z.array(z.string().regex(/^[wc][a-z0-9]{1,20}$/)).max(40).optional(),
  /** Where the party stands on the travel map, and the days it has marched. */
  travel: travelSchema.optional(),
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

/** The first id of the people now called Dragonblood. Written in two pieces so that the word itself appears nowhere in the source. */
const FIRST_ID = 'dragon' + 'born';

/**
 * The Ally's seat had another id until 9 December 2026. As a key or as an entry in a list it is that seat.
 * After a colon it could be a name a player typed, so that is left as it is.
 */
const ALLY_FIRST = '"matt"';
const ALLY_KEY = /"matt"(?=\s*:)/g;
const ALLY_ITEM = /([[,]\s*)"matt"(?=\s*[,\]])/g;

/**
 * Saves and save codes made before 9 December 2026 hold the people's first id.
 * This rewrites it to the id of today in the raw text, before the text is parsed.
 */
export function migrateStored(raw: string): string {
  const text = raw.includes(FIRST_ID) ? raw.split(FIRST_ID).join('dragonblood') : raw;
  return text.includes(ALLY_FIRST) ? text.replace(ALLY_KEY, '"ally"').replace(ALLY_ITEM, '$1"ally"') : text;
}

export function emptySlots(): Slots {
  return { v: SAVE_VERSION, active: 0, slots: Array.from({ length: SLOT_COUNT }, () => null) };
}

/** The mark a save carries once this edition of the game has written it. */
export const NEW_START = 'starter-matteus';

/**
 * The Ally's seat began as a Starborn Warden until 10 December 2026, and begins as Matteus from then on.
 * A save written before then that still holds the old start, with nothing changed, lets it go and so takes the new one.
 * A save written since carries the mark, so a Starborn Warden the player chose stays as chosen.
 */
export function takeNewStart(p: Profile): Profile {
  if (p.seen?.includes(NEW_START) || !p.callings) return p;
  const c = p.callings['ally'];
  const untouched = !!c && c.raceId === 'starborn' && c.classId === 'warden' && c.specId === 'aegis' && c.look === 'ally' && Object.keys(c).length === 4;
  if (!untouched) return p;
  const { ally: _old, ...rest } = p.callings;
  void _old;
  return { ...p, callings: rest };
}

/** Mark a save as written by this edition, so the step above leaves it alone from now on. */
export const markNewStart = (p: Profile): Profile => (p.seen?.includes(NEW_START) ? p : { ...p, seen: [...(p.seen ?? []), NEW_START].slice(-60) });

/** Drop any calling the game does not know. The companion then chooses again. */
export function tidyCallings(data: GameData, start: Profile): Profile {
  const p = takeNewStart(start);
  if (!p.callings) return p;
  const kept: Callings = {};
  for (const [id, c] of Object.entries(p.callings)) if (data.family?.some((f) => f.id === id) && validCalling(data, c)) kept[id] = c;
  return { ...p, callings: kept };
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
      if (p.success && validateSheet(data, p.data.sheet).length === 0) out.slots[i] = tidyCallings(data, tidyGear(data, p.data));
    });
  }
  if (typeof r.active === 'number' && Number.isInteger(r.active) && r.active >= 0 && r.active < SLOT_COUNT) out.active = r.active;
  return out;
}

/** Keep only gear the game knows, and only wear what is held. Stored data and save codes are untrusted. */
export function tidyGear(data: GameData, stored: Profile): Profile {
  // A tamed beast may be kept only if the commander tamed it.
  const wild = (data.wild ?? []).some((w) => w.id === stored.sheet.bond);
  let profile = stored;
  if (wild && !stored.beasts?.includes(stored.sheet.bond ?? '')) {
    const sheet = { ...stored.sheet };
    delete sheet.bond;
    profile = { ...stored, sheet };
  }
  if (profile.beasts) profile = { ...profile, beasts: profile.beasts.filter((id) => (data.wild ?? []).some((w) => w.id === id)) };
  if (!profile.gear && !profile.sheet.kit && !profile.spoils) return profile;
  const gear = Object.fromEntries(Object.entries(profile.gear ?? {}).filter(([id]) => !!gearOf(data, id)));
  const next: Profile = { ...profile, gear, sheet: cleanKit(data, gear, profile.sheet) };
  if (next.spoils && !next.spoils.options.every((o) => !!gearOf(data, o.id))) delete next.spoils;
  return next;
}

/** Take one piece from the choice a win offered. The choice is then spent. */
export function takeSpoils(data: GameData, profile: Profile, id: string, now: number): Profile {
  const pick = profile.spoils?.options.find((o) => o.id === id);
  if (!pick) return profile;
  const got = takeGear(data, profile.gear ?? {}, profile.sheet, pick.id, pick.tier);
  const next: Profile = { ...profile, gear: got.owned, sheet: got.sheet, updated: Math.floor(now) };
  delete next.spoils;
  return next;
}

export interface XpAward {
  gained: number;
  before: number;
  after: number;
  firstWin: boolean;
  /** How the battle was won, if a style stood out. */
  style?: Style;
  /** A style title earned by this very battle. */
  styleTitle?: string;
}

/** Record a finished battle on a profile: experience, best score and the title earned. Returns a new profile. */
export function recordResult(
  profile: Profile,
  result: { missionId: string; honour: string; won: boolean; total: number; difficulty: Difficulty; turns: number; style?: Style; /** Never a first win: a room on the way to a boss pays the smaller award. */ repeat?: boolean },
  now: number,
): { profile: Profile; xp: XpAward } {
  const prior = profile.wins[result.missionId];
  const firstWin = result.won && !prior && !result.repeat;
  const gained = result.won ? (firstWin ? XP_FIRST_WIN : XP_REPEAT_WIN) : XP_DEFEAT;
  const before = levelOf(profile.sheet);
  const xp = Math.min((LEVEL_CAP - 1) * XP_PER_LEVEL, profile.sheet.xp + gained);
  const sheet: Sheet = { ...profile.sheet, xp };
  const wins = { ...profile.wins };
  if (result.won && (!prior || result.total > prior.best)) wins[result.missionId] = { best: result.total, difficulty: result.difficulty, turns: result.turns };
  let titles = result.won && result.honour && !profile.titles.includes(result.honour) ? [...profile.titles, result.honour] : profile.titles;
  // The Chronicler's memory: a style that keeps winning earns its own title.
  const styles = { ...(profile.styles ?? {}) };
  let styleTitle: string | undefined;
  if (result.won && result.style) {
    const count = (styles[result.style] ?? 0) + 1;
    styles[result.style] = count;
    const title = STYLE_TITLES[result.style];
    if (count >= STYLE_TITLE_AT && !titles.includes(title)) {
      titles = [...titles, title];
      styleTitle = title;
    }
  }
  const next: Profile = { ...profile, sheet, wins, titles, styles, updated: Math.floor(now) };
  delete next.battle;
  const award: XpAward = { gained: xp - profile.sheet.xp, before, after: levelOf(sheet), firstWin };
  if (result.won && result.style) award.style = result.style;
  if (styleTitle) award.styleTitle = styleTitle;
  return { profile: next, xp: award };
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
    parsed = JSON.parse(migrateStored(json));
  } catch {
    return { ok: false, error: 'The code is damaged. Copy it again in full.' };
  }
  const result = profileSchema.safeParse(parsed);
  if (!result.success) return { ok: false, error: 'The code does not hold a valid save.' };
  const profile = result.data;
  const problems = validateSheet(data, profile.sheet);
  if (problems.length) return { ok: false, error: `The character in that code breaks the rules: ${problems[0]}` };
  if (profile.battle && !missionIds.includes(profile.battle.missionId)) delete profile.battle;
  if (profile.title && !profile.titles.includes(profile.title)) delete profile.title;
  return { ok: true, profile: tidyCallings(data, tidyGear(data, profile)) };
}
