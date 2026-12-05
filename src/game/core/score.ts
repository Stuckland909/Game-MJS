import { activeUnits } from './board';
import type { MissionData } from './schemas';
import type { Difficulty, GameState } from './types';

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = { easy: 1, normal: 1.5, hard: 2 };

export interface ScoreBreakdown {
  outcome: number;
  economy: number;
  art: number;
  base: number;
  /** Bonus from a won gambit, added before the difficulty multiplier. */
  gambit: number;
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
    case 'hold':
      return !!o.target && (state.holds[o.target] ?? 0) >= (o.value ?? 1);
    case 'hold-out':
      return state.outcome === 'victory';
    case 'spare':
      return state.outcome === 'victory' && state.stats.enemyFallen <= (o.value ?? 0);
  }
}

/** Score out of 1,000 before the difficulty multiplier. See docs/MASTER-BRIEF.md, scoring. */
export function scoreBattle(mission: MissionData, state: GameState, simulated = false, gambitBonus = 0): ScoreBreakdown {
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
    case 'bloodless':
      // Attack by Stratagem: fewer dead on both sides.
      artRatio = 0.5 * care + 0.5 * (enemies ? 1 - state.stats.enemyFallen / enemies : 1);
      break;
    case 'focus':
      // Weak Points and Strong: blows that land where another has already landed.
      artRatio = state.stats.attacksLanded ? Math.min(1, (state.stats.focusedAttacks / state.stats.attacksLanded) * 2) : 0;
      break;
    case 'tempo':
      // Manoeuvring: speed, and enemy blows drawn onto empty ground.
      artRatio = 0.6 * Math.min(1, speed * 1.4) + 0.4 * Math.min(1, state.stats.enemyAttacksWasted / 3);
      break;
    case 'ground':
      // Terrain: time spent on ground that protects, and the party kept whole.
      artRatio = 0.6 * (state.stats.unitTurns ? Math.min(1, (state.stats.coverTurns / state.stats.unitTurns) * 2) : 0) + 0.4 * care;
      break;
    case 'intelligence': {
      // The Use of Spies: your blows land, theirs do not.
      const ordered = state.stats.attacksOrdered;
      artRatio = 0.5 * (ordered ? state.stats.attacksLanded / ordered : 0) + 0.5 * Math.min(1, state.stats.enemyAttacksWasted / 4);
      break;
    }
    case 'swift':
      // Waging War: a short campaign, fed from the enemy's own stores.
      artRatio = 0.6 * Math.min(1, speed * 1.4) + 0.4 * (state.supply.some((x) => x.capturable && x.owner === 'player') ? 1 : 0);
      break;
    case 'unbeaten': {
      // Tactical Dispositions: beyond defeat first. Nobody lost, and little blood given.
      const full = state.units.filter((u) => u.side === 'player' && !u.summonerId).reduce((a, u) => a + u.maxHp, 0);
      artRatio = 0.5 * care + 0.5 * (full ? Math.max(0, 1 - state.stats.damageTaken / full) : 0);
      break;
    }
    case 'energy':
      // Energy: blows that land together, and a fight that ends like a torrent.
      artRatio = 0.6 * (state.stats.attacksLanded ? Math.min(1, (state.stats.focusedAttacks / state.stats.attacksLanded) * 2) : 0) + 0.4 * Math.min(1, speed * 1.4);
      break;
    case 'variation': {
      // Variation of Tactics: orders that still fit the field, and the fight that was not needed left unfought.
      const ordered = state.stats.attacksOrdered;
      artRatio = 0.4 * (ordered ? state.stats.attacksLanded / ordered : 1) + 0.3 * care + 0.3 * (enemies ? 1 - state.stats.enemyFallen / enemies : 1);
      break;
    }
    case 'fire':
      // The Attack by Fire: the fire is followed up at once, and none of your own are caught in it.
      artRatio = 0.5 * Math.min(1, speed * 1.4) + 0.5 * care;
      break;
    case 'mastery': {
      // The Nine Situations: every earlier lesson at once.
      const ordered = state.stats.attacksOrdered;
      const planning = ordered ? state.stats.attacksLanded / ordered : 0;
      const focus = state.stats.attacksLanded ? Math.min(1, (state.stats.focusedAttacks / state.stats.attacksLanded) * 2) : 0;
      artRatio = (planning + focus + care) / 3;
      break;
    }
  }
  const art = won ? Math.round(300 * Math.min(1, artRatio)) : 0;
  const base = outcome + economy + art;
  const multiplier = DIFFICULTY_MULTIPLIER[state.difficulty];
  const gambit = won ? Math.max(0, Math.round(gambitBonus)) : 0;
  // A won gambit adds its stated bonus after the difficulty multiplier.
  const total = Math.round(base * multiplier * (simulated ? 0.5 : 1)) + gambit;
  return { outcome, economy, art, base, gambit, multiplier, simulated, total, objectivesMet: met };
}
