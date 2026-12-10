import { z } from 'zod';
import type { GameData, Reward } from './character';
import type { Difficulty } from './types';

/**
 * The four rare combat mounts. None of them drops. Each is earned by a feat on hard, and each
 * needs a rider of high level. Feats that take several battles are counted on the profile.
 * Eight more are bred by the peoples, one each. The commander is given each on reaching its level.
 */

/** Rare mounts join at the top tier of gear. */
export const RARE_TIER = 2;
export const FLAWLESS_NEEDED = 4;
export const WAGERS_NEEDED = 3;
export const DRACO_LEVEL = 18;

const ids = z.array(z.string().max(40)).max(40);
export const featsSchema = z.object({
  /** Campaign missions won on hard with no one lost. */
  flawless: ids.optional(),
  /** Campaign missions where the Chronicler's wager was won on hard. */
  wagers: ids.optional(),
});
export type Feats = z.infer<typeof featsSchema>;

/** What a finished battle tells the stable master. */
export interface BattleFacts {
  missionId: string;
  kind: 'campaign' | 'skirmish' | 'other';
  /** The last mission of the campaign. */
  last: boolean;
  won: boolean;
  difficulty: Difficulty;
  /** Party members down at the end. Summons do not count. */
  lost: number;
  wagerWon: boolean;
  /** A simulated battle earns no mount. */
  simulated: boolean;
  /** The commander's level when the battle was fought. */
  level: number;
  /** Every campaign mission has been won, counting this battle. */
  campaignDone: boolean;
}

const counts = (f: BattleFacts): boolean => f.won && f.difficulty === 'hard' && !f.simulated;
const add = (list: readonly string[] | undefined, id: string): string[] => (list?.includes(id) ? [...list] : [...(list ?? []), id]);

/** Count a battle toward the feats that take more than one. */
export function noteFeats(feats: Feats | undefined, f: BattleFacts): Feats {
  const next: Feats = { ...(feats ?? {}) };
  if (!counts(f) || f.kind !== 'campaign') return next;
  if (f.lost === 0) next.flawless = add(next.flawless, f.missionId);
  if (f.wagerWon) next.wagers = add(next.wagers, f.missionId);
  return next;
}

/** The rare mounts whose feat stands complete after this battle. Pass the feats as noteFeats left them. */
export function rareEarned(feats: Feats, f: BattleFacts): string[] {
  if (!counts(f)) return [];
  const out: string[] = [];
  if (f.kind === 'campaign' && f.last) out.push('olophant');
  if ((feats.flawless?.length ?? 0) >= FLAWLESS_NEEDED) out.push('momma-bear');
  if (f.kind === 'skirmish' && f.campaignDone && f.level >= DRACO_LEVEL && f.lost === 0) out.push('draco');
  if ((feats.wagers?.length ?? 0) >= WAGERS_NEEDED) out.push('basilisk');
  return out;
}

/** How far a counted feat has come, for the stable list. Feats won in one battle have no count. */
export function featProgress(id: string, feats: Feats | undefined): string | undefined {
  if (id === 'momma-bear') return `${Math.min(FLAWLESS_NEEDED, feats?.flawless?.length ?? 0)} of ${FLAWLESS_NEEDED}`;
  if (id === 'basilisk') return `${Math.min(WAGERS_NEEDED, feats?.wagers?.length ?? 0)} of ${WAGERS_NEEDED}`;
  return undefined;
}

export const rareMounts = (data: GameData): Reward[] => data.loot.items.filter((r) => r.kind === 'mount' && r.rare === true);

/** Mounts bred by the peoples join at the middle tier of gear, between what is found and what is earned by a feat. */
export const BRED_TIER = 1;

/** The mounts the peoples breed, in the order of the levels that bring them. */
export const bredMounts = (data: GameData): Reward[] => data.loot.items.filter((r) => r.kind === 'mount' && r.level !== undefined).sort((a, b) => a.level! - b.level!);

/** The bred mounts a commander of this level is due and does not hold yet. */
export const bredDue = (data: GameData, level: number, owned: Readonly<Record<string, number>>): string[] =>
  bredMounts(data)
    .filter((r) => r.level! <= level && owned[r.id] === undefined)
    .map((r) => r.id);

/** Gear that may drop or come as spoils. Rare mounts are earned and bred mounts are given, never found. */
export const droppable = (data: GameData): Reward[] => data.loot.items.filter((r) => !r.rare && !r.coop && r.level === undefined);
