import type { GameData, KitSlot, Loot, Reward, Sheet } from './character';
import { KIT_SLOTS } from './character';
import type { Content } from './game';
import { hashSeed, Rng } from './rng';
import type { MissionData } from './schemas';
import type { Difficulty, GameState } from './types';

/**
 * Gear drops. Every defeated enemy has a chance to drop one piece from the mission's table.
 * A boss always drops, and from better odds. A win also offers a choice of three.
 * Rolls come from the battle's seed, so a replay of the same battle finds the same gear.
 */
export interface Drop {
  id: string;
  tier: number;
  /** Who dropped it. */
  from: string;
  boss: boolean;
}

export type Owned = Record<string, number>;

/** Pick a tier from a table of weights. More rolls keep the best one. */
function rollTier(rng: Rng, weights: readonly number[], rolls: number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let best = 0;
  for (let i = 0; i < Math.max(1, rolls); i++) {
    let x = rng.next() * total;
    let tier = 0;
    for (let t = 0; t < weights.length; t++) {
      x -= weights[t] ?? 0;
      if (x < 0) {
        tier = t;
        break;
      }
      tier = t;
    }
    best = Math.max(best, tier);
  }
  return best;
}

/**
 * The chance of each tier when a piece drops, as shares that add to 1. With more than one roll
 * the best is kept, so the odds lean toward the higher tiers.
 */
export function tierOdds(weights: readonly number[], rolls: number): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return weights.map(() => 0);
  const n = Math.max(1, rolls);
  let below = 0;
  return weights.map((w) => {
    const upTo = below + w / total;
    const share = upTo ** n - below ** n;
    below = upTo;
    return share;
  });
}

/** What the defeated enemies of a won battle dropped. A lost battle keeps its gear. */
export function rollDrops(loot: Loot, content: Content, mission: MissionData, state: GameState): Drop[] {
  const table = mission.rewards ?? [];
  if (state.outcome !== 'victory' || mission.practice || table.length === 0) return [];
  const d: Difficulty = state.difficulty;
  const out: Drop[] = [];
  for (const u of state.units) {
    if (u.side !== 'enemy' || u.state === 'active') continue;
    const boss = content.templates[u.templateId]?.boss === true;
    const rng = new Rng(hashSeed(state.seed, 'loot', u.id));
    if (!boss && rng.next() >= loot.drops.chance[d]) continue;
    const id = table[rng.int(table.length)];
    if (!id) continue;
    out.push({ id, tier: rollTier(rng, boss ? loot.drops.boss : loot.drops.enemy, loot.drops.rolls[d]), from: u.name, boss });
  }
  return out;
}

/** The choice a win offers: each piece on the mission's table at a rolled tier. A wager won rolls once more. */
export function rollSpoils(loot: Loot, mission: MissionData, state: GameState, wagerWon = false): { id: string; tier: number }[] {
  const table = mission.rewards ?? [];
  if (state.outcome !== 'victory' || mission.practice) return [];
  const rolls = loot.drops.rolls[state.difficulty] + (wagerWon ? 1 : 0);
  return table.map((id, i) => ({ id, tier: rollTier(new Rng(hashSeed(state.seed, 'spoils', i)), loot.drops.victory, rolls) }));
}

export const gearOf = (data: GameData, id: string): Reward | undefined => data.loot.items.find((r) => r.id === id);

/** How a new piece compares with what the commander holds. */
export function compare(owned: Owned, id: string, tier: number): 'new' | 'better' | 'same' | 'worse' {
  const have = owned[id];
  if (have === undefined) return 'new';
  return tier > have ? 'better' : tier === have ? 'same' : 'worse';
}

/**
 * Add a piece to the commander's gear. Only the best tier of each piece is kept.
 * An empty slot takes the piece at once, and a worn piece is raised to the better tier.
 */
export function takeGear(data: GameData, owned: Owned, sheet: Sheet, id: string, tier: number): { owned: Owned; sheet: Sheet; kept: boolean } {
  const item = gearOf(data, id);
  if (!item || compare(owned, id, tier) === 'same' || compare(owned, id, tier) === 'worse') return { owned, sheet, kept: false };
  const next: Owned = { ...owned, [id]: tier };
  const worn = sheet.kit?.[item.kind];
  const kit = !worn || worn.id === id ? { ...(sheet.kit ?? {}), [item.kind]: { id, tier } } : sheet.kit;
  return { owned: next, sheet: kit ? { ...sheet, kit } : sheet, kept: true };
}

/** Wear a piece the commander holds, or clear the slot with no id. */
export function wear(data: GameData, owned: Owned, sheet: Sheet, slot: KitSlot, id?: string): Sheet {
  const kit = { ...(sheet.kit ?? {}) };
  if (!id) {
    delete kit[slot];
    return { ...sheet, kit };
  }
  const item = gearOf(data, id);
  const tier = owned[id];
  if (!item || item.kind !== slot || tier === undefined) return sheet;
  return { ...sheet, kit: { ...kit, [slot]: { id, tier } } };
}

/** Drop anything worn that the commander does not hold at that tier. Saves and codes are untrusted. */
export function cleanKit(data: GameData, owned: Owned, sheet: Sheet): Sheet {
  if (!sheet.kit) return sheet;
  const kit = { ...sheet.kit };
  for (const slot of KIT_SLOTS) {
    const worn = kit[slot];
    if (!worn) continue;
    const item = gearOf(data, worn.id);
    if (!item || item.kind !== slot || owned[worn.id] === undefined || owned[worn.id]! < worn.tier) delete kit[slot];
  }
  return { ...sheet, kit };
}
