import { activeUnits } from './board';
import type { MissionData } from './schemas';
import type { Difficulty, GameState } from './types';

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = { easy: 1, normal: 1.5, hard: 2 };

export interface ScoreBreakdown {
  outcome: number;
  economy: number;
  art: number;
  base: number;
  multiplier: number;
  simulated: boolean;
  total: number;
  objectivesMet: string[];
}

export function objectiveMet(state: GameState, id: string): boolean {
  const o = state.objectives.find((x) => x.id === id);
  if (!o) return false;
  switch (o.kind) {
    case 'rout':
      return activeUnits(state, 'enemy').length === 0;
    case 'capture':
      return state.supply.some((s) => s.id === o.target && s.owner === 'player');
    case 'no-losses':
      return state.stats.playerLosses === 0;
    case 'turn-limit':
      return state.turn - 1 <= (o.value ?? state.maxTurns);
    case 'hero-survives':
      return state.units.some((u) => u.isHero && u.state === 'active');
  }
}

/** Score out of 1,000 before the difficulty multiplier. See docs/MASTER-BRIEF.md, scoring. */
export function scoreBattle(mission: MissionData, state: GameState, simulated = false): ScoreBreakdown {
  const won = state.outcome === 'victory';
  const optional = state.objectives.filter((o) => o.optional);
  const met = state.objectives.filter((o) => objectiveMet(state, o.id)).map((o) => o.id);
  const optionalMet = optional.filter((o) => met.includes(o.id)).length;
  const outcome = won ? Math.round(250 + (optional.length ? (150 * optionalMet) / optional.length : 150)) : 0;

  const turnsUsed = Math.max(1, state.turn - 1);
  const party = state.units.filter((u) => u.side === 'player').length;
  const speed = Math.max(0, 1 - (turnsUsed - 1) / state.maxTurns);
  const care = Math.max(0, 1 - state.stats.playerLosses / Math.max(1, party));
  const enemies = state.units.filter((u) => u.side === 'enemy').length;
  const mercy = enemies ? state.stats.enemySurrendered / enemies : 0;
  const economy = won ? Math.min(300, Math.round(120 * speed + 150 * care + 60 * mercy)) : 0;

  let artRatio = 0;
  switch (mission.art) {
    case 'planning': {
      const ordered = state.stats.attacksOrdered;
      artRatio = ordered ? state.stats.attacksLanded / ordered : 0;
      break;
    }
    case 'economy':
      artRatio = care * 0.6 + mercy * 0.4;
      break;
    case 'capture':
      artRatio = state.supply.some((s) => s.capturable && s.owner === 'player') ? care : 0;
      break;
  }
  const art = won ? Math.round(300 * Math.min(1, artRatio)) : 0;
  const base = outcome + economy + art;
  const multiplier = DIFFICULTY_MULTIPLIER[state.difficulty];
  const total = Math.round(base * multiplier * (simulated ? 0.5 : 1));
  return { outcome, economy, art, base, multiplier, simulated, total, objectivesMet: met };
}
