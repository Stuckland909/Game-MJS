import type { Hex } from './hex';

export type Side = 'player' | 'enemy';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type Role = 'tank' | 'healer' | 'damage';
export type Shape = 'circle' | 'square' | 'triangle' | 'diamond' | 'hexagon' | 'star';
export type DamageType =
  | 'physical'
  | 'fire'
  | 'frost'
  | 'wind'
  | 'earth'
  | 'shadow'
  | 'holy'
  | 'arcane';

export const DAMAGE_TYPES: readonly DamageType[] = [
  'physical',
  'fire',
  'frost',
  'wind',
  'earth',
  'shadow',
  'holy',
  'arcane',
];

export type Terrain = 'plain' | 'forest' | 'hill' | 'brush' | 'water' | 'rock';

export const TERRAIN_CODES: Record<string, Terrain> = {
  '.': 'plain',
  f: 'forest',
  h: 'hill',
  b: 'brush',
  '~': 'water',
  '#': 'rock',
};

export interface TerrainInfo {
  cost: number;
  passable: boolean;
  defence: number;
  conceals: boolean;
}

export const TERRAIN: Record<Terrain, TerrainInfo> = {
  plain: { cost: 1, passable: true, defence: 0, conceals: false },
  forest: { cost: 2, passable: true, defence: 0.2, conceals: true },
  hill: { cost: 2, passable: true, defence: 0.1, conceals: false },
  brush: { cost: 1, passable: true, defence: 0, conceals: true },
  water: { cost: 99, passable: false, defence: 0, conceals: false },
  rock: { cost: 99, passable: false, defence: 0, conceals: false },
};

/** The single set of effects every ability is built from. Grows with the build queue. */
export type Effect =
  | { kind: 'damage'; amount: number; dtype: DamageType }
  | { kind: 'heal'; amount: number }
  | { kind: 'dot'; amount: number; turns: number; dtype: DamageType }
  | { kind: 'shield'; amount: number; turns: number }
  | { kind: 'stun'; turns: number }
  | { kind: 'root'; turns: number }
  | { kind: 'slow'; turns: number }
  | { kind: 'haste'; turns: number }
  | { kind: 'taunt'; turns: number }
  | { kind: 'cleanse'; amount: number }
  | { kind: 'knockback'; hexes: number };

export type EffectKind = Effect['kind'];

export type TargetKind = 'enemy' | 'ally' | 'self';

export interface AbilityDef {
  id: string;
  name: string;
  desc: string;
  target: TargetKind;
  range: number;
  cooldown: number;
  effects: Effect[];
}

export interface UnitTemplate {
  id: string;
  name: string;
  title: string;
  role: Role;
  shape: Shape;
  maxHp: number;
  move: number;
  initiative: number;
  defence: number;
  vision: number;
  abilities: AbilityDef[];
}

export type StatusKind = 'dot' | 'shield' | 'stun' | 'root' | 'slow' | 'haste' | 'taunt' | 'braced';

export interface Status {
  kind: StatusKind;
  turns: number;
  amount?: number;
  dtype?: DamageType;
  sourceId?: string;
}

export interface Unit {
  id: string;
  templateId: string;
  name: string;
  side: Side;
  isHero: boolean;
  pos: Hex;
  hp: number;
  maxHp: number;
  morale: number;
  statuses: Status[];
  cooldowns: Record<string, number>;
  threat: number;
  state: 'active' | 'fallen' | 'surrendered';
}

export interface Order {
  unitId: string;
  /** Hexes to walk through, excluding the start. Empty means stay. */
  path: Hex[];
  abilityId?: string;
  targetId?: string;
}

export interface SupplySource {
  id: string;
  pos: Hex;
  owner: Side;
  capturable: boolean;
}

export interface MapState {
  cols: number;
  rows: number;
  /** keyed by HexKey */
  terrain: Record<string, Terrain>;
}

export interface Objective {
  id: string;
  text: string;
  kind: 'rout' | 'capture' | 'no-losses' | 'turn-limit' | 'hero-survives';
  value?: number;
  target?: string;
  optional: boolean;
}

export interface GameState {
  rulesVersion: number;
  missionId: string;
  seed: number;
  difficulty: Difficulty;
  turn: number;
  maxTurns: number;
  map: MapState;
  units: Unit[];
  supply: SupplySource[];
  objectives: Objective[];
  outcome: 'ongoing' | 'victory' | 'defeat';
  /** Sealed order sets, one entry per resolved turn, for replay and scoring. */
  log: { player: Order[]; enemy: Order[] }[];
  stats: BattleStats;
}

export interface BattleStats {
  attacksOrdered: number;
  attacksLanded: number;
  attacksWasted: number;
  playerLosses: number;
  enemyFallen: number;
  enemySurrendered: number;
  damageTaken: number;
}

export type GameEvent =
  | { t: 'turn'; turn: number }
  | { t: 'dot'; unitId: string; amount: number; dtype: DamageType }
  | { t: 'stunned'; unitId: string }
  | { t: 'move'; unitId: string; from: Hex; to: Hex }
  | { t: 'blocked'; unitId: string; at: Hex; byId?: string; reason: 'occupied' | 'zone' | 'terrain' }
  | { t: 'ability'; unitId: string; abilityId: string; targetId: string }
  | { t: 'out-of-range'; unitId: string; abilityId: string; targetId: string }
  | { t: 'target-gone'; unitId: string; abilityId: string; targetId: string }
  | { t: 'taunted'; unitId: string; byId: string }
  | {
      t: 'damage';
      sourceId: string;
      targetId: string;
      amount: number;
      absorbed: number;
      dtype: DamageType;
      flanked: boolean;
    }
  | { t: 'heal'; sourceId: string; targetId: string; amount: number }
  | { t: 'status'; targetId: string; kind: StatusKind; turns: number }
  | { t: 'cleanse'; targetId: string; removed: number }
  | { t: 'knockback'; targetId: string; to: Hex }
  | { t: 'fall'; unitId: string; byId?: string }
  | { t: 'supply'; unitId: string; inSupply: boolean }
  | { t: 'surrounded'; unitId: string }
  | { t: 'morale'; unitId: string; morale: number }
  | { t: 'surrender'; unitId: string }
  | { t: 'capture'; supplyId: string; side: Side }
  | { t: 'outcome'; outcome: 'victory' | 'defeat'; reason: string };
