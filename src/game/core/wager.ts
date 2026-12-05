import { z } from 'zod';
import type { GameOptions } from './game';
import type { MissionData } from './schemas';
import type { GameState } from './types';

/**
 * The Chronicler's three ways of shaping a battle.
 * A choice is made between missions and changes the next one through data.
 * A gambit is an optional wager before a battle. Winning on its terms pays bonus score.
 * A twist is the battle's one event and lives on the mission itself.
 */
export const gambitSchema = z.object({
  id: z.string().max(40),
  name: z.string(),
  /** What the Chronicler says when offering it. Three sentences at most. */
  offer: z.string(),
  /** The terms in plain words, shown on the dispatch. */
  terms: z.string(),
  kind: z.enum(['no-losses', 'turn-limit', 'fog', 'short-handed', 'spare-all']),
  bonus: z.number().int().min(10).max(400),
});
export type Gambit = z.infer<typeof gambitSchema>;

/** Gambits that make sense on this mission. Sparing every enemy needs a way to win without a rout. */
export function eligibleGambits(mission: MissionData, all: readonly Gambit[]): Gambit[] {
  if (mission.practice) return [];
  const bloodlessWin = mission.objectives.some((o) => !o.optional && (o.kind === 'capture' || o.kind === 'hold' || o.kind === 'hold-out'));
  const companions = mission.party.filter((s) => !s.hero).length;
  return all.filter((g) => (g.kind !== 'spare-all' || bloodlessWin) && (g.kind !== 'short-handed' || companions >= 2));
}

/** One gambit is offered per battle. It rotates with the mission and the number of attempts so far. */
export function offeredGambit(mission: MissionData, all: readonly Gambit[], attempt: number): Gambit | undefined {
  const list = eligibleGambits(mission, all);
  return list.length ? list[(mission.order + Math.max(0, attempt)) % list.length] : undefined;
}

/** The turn limit a "swift" gambit sets: three fifths of the turns the mission allows. */
export function gambitTurns(mission: MissionData): number {
  return Math.max(3, Math.ceil(mission.maxTurns * 0.6));
}

/** The chosen option of this mission's Chronicler choice, if any. */
export function chosenOption(mission: MissionData, optionId: string | undefined): NonNullable<MissionData['choice']>['options'][number] | undefined {
  return mission.choice?.options.find((o) => o.id === optionId);
}

/** Fold a choice and a gambit into the options a battle starts with. */
export function shapeBattle(mission: MissionData, opts: GameOptions, optionId?: string, gambit?: Gambit): GameOptions {
  const out: GameOptions = { ...opts, conditions: { vision: opts.conditions?.vision ?? 0, ranged: opts.conditions?.ranged ?? 0 } };
  const cond = out.conditions as { vision: number; ranged: number };
  const e = chosenOption(mission, optionId)?.effect;
  if (e) {
    cond.vision += e.vision ?? 0;
    cond.ranged += e.ranged ?? 0;
    if (e.partyHpPct) out.partyHpPct = (out.partyHpPct ?? 0) + e.partyHpPct;
    if (e.enemyHpPct) out.enemyHpPct = (out.enemyHpPct ?? 0) + e.enemyHpPct;
    if (e.enemyMorale) out.enemyMorale = (out.enemyMorale ?? 0) + e.enemyMorale;
    if (e.ally) out.allies = [...(out.allies ?? []), e.ally];
  }
  if (gambit?.kind === 'fog') cond.vision -= 1;
  if (gambit?.kind === 'short-handed' && out.party && out.party.length > 2) out.party = out.party.slice(0, -1);
  return out;
}

/** Whether the wager was won. Every gambit needs a victory first. */
export function gambitWon(gambit: Gambit, mission: MissionData, state: GameState): boolean {
  if (state.outcome !== 'victory') return false;
  switch (gambit.kind) {
    case 'no-losses':
      return state.stats.playerLosses === 0;
    case 'turn-limit':
      return state.turn - 1 <= gambitTurns(mission);
    case 'spare-all':
      return state.stats.enemyFallen === 0;
    case 'fog':
    case 'short-handed':
      return true;
  }
}
