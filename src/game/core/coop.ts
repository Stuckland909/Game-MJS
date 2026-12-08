import { levelOf, LEVEL_CAP, XP_PER_LEVEL, type GameData, type Reward, type Sheet } from './character';
import type { Content } from './game';
import { compare, rollDrops, takeGear, type Drop } from './loot';
import { hashSeed, Rng } from './rng';
import { XP_DEFEAT, XP_REPEAT_WIN, type Profile } from './save';
import type { MissionData } from './schemas';
import type { GameState } from './types';

/**
 * What a battle fought together pays. Each device pays its own saved commander, once for each game.
 * A win pays the experience of a repeat win, the gear the defeated dropped, and one piece of warband spoils.
 * Warband spoils are pieces no solo battle gives: no mission, dungeon or skirmish table may name one.
 * A defeat pays the experience of a defeat and nothing else.
 */

/** How many paid games a save remembers. An older game than these could pay twice, which harms no one else. */
export const COOP_PAID_MAX = 40;

/** The pieces only a battle fought together gives. */
export const coopOnly = (data: GameData): Reward[] => data.loot.items.filter((r) => r.coop === true);

export type Status = ReturnType<typeof compare>;

export interface CoopAward {
  won: boolean;
  /** Experience gained, and the level before and after. */
  xp: { gained: number; before: number; after: number };
  drops: (Drop & { status: Status })[];
  /** The piece of warband spoils. Absent on a defeat. */
  prize?: { id: string; tier: number; status: Status };
}

/** The key a game is remembered by: a warband game by its id, a two-player game by its seed. */
export const coopKey = (kind: 'w' | 'c', id: string | number): string => `${kind}${String(id).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)}`;

/** Pick a tier from a table of weights, keeping the best of several rolls. */
function rollTier(rng: Rng, weights: readonly number[], rolls: number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let best = 0;
  for (let i = 0; i < Math.max(1, rolls); i++) {
    let x = rng.next() * total;
    let tier = 0;
    for (let t = 0; t < weights.length; t++) {
      tier = t;
      x -= weights[t] ?? 0;
      if (x < 0) break;
    }
    best = Math.max(best, tier);
  }
  return best;
}

/**
 * The piece of warband spoils a win pays one seat. The roll comes from the battle's seed and the seat,
 * so each player draws their own and a replay finds the same piece. A warband of three or four rolls the tier once more.
 * A piece the commander lacks, or holds at a lower tier, is preferred.
 */
export function coopPrize(data: GameData, state: GameState, seat: number, players: number, owned: Record<string, number>): { id: string; tier: number } | undefined {
  const pool = coopOnly(data);
  if (state.outcome !== 'victory' || !pool.length) return undefined;
  const rng = new Rng(hashSeed(state.seed, 'coop', seat));
  const tier = rollTier(rng, data.loot.drops.victory, data.loot.drops.rolls[state.difficulty] + (players > 2 ? 1 : 0));
  const wanted = pool.filter((r) => owned[r.id] === undefined || owned[r.id]! < tier);
  const from = wanted.length ? wanted : pool;
  const item = from[rng.int(from.length)];
  return item ? { id: item.id, tier } : undefined;
}

/**
 * Pay a finished battle fought together onto a profile. Returns nothing while the battle is still going,
 * or when this game has already paid this save.
 */
export function awardCoop(
  data: GameData,
  content: Content,
  profile: Profile,
  o: { key: string; mission: MissionData; state: GameState; seat: number; players: number; now: number },
): { profile: Profile; award: CoopAward } | undefined {
  if (o.state.outcome === 'ongoing' || profile.coop?.includes(o.key)) return undefined;
  const won = o.state.outcome === 'victory';
  const before = levelOf(profile.sheet);
  const xp = Math.min((LEVEL_CAP - 1) * XP_PER_LEVEL, profile.sheet.xp + (won ? XP_REPEAT_WIN : XP_DEFEAT));
  let sheet: Sheet = { ...profile.sheet, xp };
  let owned = profile.gear ?? {};
  const take = (id: string, tier: number): Status => {
    const status = compare(owned, id, tier);
    const got = takeGear(data, owned, sheet, id, tier);
    owned = got.owned;
    sheet = got.sheet;
    return status;
  };
  const drops = rollDrops(data.loot, content, o.mission, o.state).map((d) => ({ ...d, status: take(d.id, d.tier) }));
  const rolled = coopPrize(data, o.state, o.seat, o.players, owned);
  const prize = rolled ? { ...rolled, status: take(rolled.id, rolled.tier) } : undefined;
  const next: Profile = { ...profile, sheet, gear: owned, coop: [...(profile.coop ?? []), o.key].slice(-COOP_PAID_MAX), updated: Math.floor(o.now) };
  return { profile: next, award: { won, xp: { gained: xp - profile.sheet.xp, before, after: levelOf(sheet) }, drops, ...(prize ? { prize } : {}) } };
}
