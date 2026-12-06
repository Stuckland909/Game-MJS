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

export type WardSubstance = 'stone' | 'tide' | 'radiant' | 'gale';

/** How each ward substance fares against each damage type. Others are neutral. */
export const WARD_TABLE: Record<WardSubstance, { strong: DamageType[]; weak: DamageType[] }> = {
  stone: { strong: ['physical', 'wind'], weak: ['frost'] },
  tide: { strong: ['fire', 'earth'], weak: ['wind'] },
  radiant: { strong: ['shadow', 'arcane'], weak: ['physical'] },
  gale: { strong: ['frost', 'holy'], weak: ['fire'] },
};

/** The single set of effects every ability is built from. Defined once, here. */
export type Effect =
  | { kind: 'damage'; amount: number; dtype: DamageType }
  | { kind: 'heal'; amount: number }
  | { kind: 'dot'; amount: number; turns: number; dtype: DamageType }
  | { kind: 'shield'; amount: number; turns: number }
  | { kind: 'ward'; substance: WardSubstance; amount: number; turns: number }
  | { kind: 'dr'; percent: number; turns: number }
  | { kind: 'convert'; turns: number; over: number }
  | { kind: 'stun'; turns: number }
  | { kind: 'silence'; turns: number }
  | { kind: 'root'; turns: number }
  | { kind: 'slow'; turns: number }
  | { kind: 'haste'; turns: number }
  | { kind: 'taunt'; turns: number }
  | { kind: 'cleanse'; amount: number }
  | { kind: 'dispel'; amount: number }
  | { kind: 'knockback'; hexes: number }
  | { kind: 'swap' }
  | { kind: 'stealth'; turns: number }
  | { kind: 'summon'; templateId: string; turns: number }
  | { kind: 'minion'; templateId: string }
  | { kind: 'decoy'; turns: number }
  | { kind: 'transform'; templateId: string; turns: number }
  | { kind: 'resurrect'; fraction: number; hpCostFraction: number }
  | { kind: 'terrain'; terrain: Terrain; turns: number }
  | { kind: 'portal'; turns: number }
  | { kind: 'conjure'; itemId: string; count: number }
  | { kind: 'rewind' }
  | { kind: 'movement'; mode: 'blink' | 'charge' | 'glide'; turns: number }
  | { kind: 'rest'; turns: number }
  | { kind: 'morale'; amount: number }
  /** Tames a wild beast on the target hex, if the tamer's level allows it. The beast then fights for the tamer. */
  | { kind: 'tame'; level: number }
  /** Wipes the threat every foe has built up. The tank must draw the eye again. */
  | { kind: 'calm' }
  | { kind: 'recoil'; fraction: number }
  | { kind: 'drain'; fraction: number };

export type EffectKind = Effect['kind'];

export type TargetKind = 'enemy' | 'ally' | 'self' | 'hex' | 'fallen-ally';

export interface AbilityDef {
  id: string;
  name: string;
  desc: string;
  target: TargetKind;
  range: number;
  cooldown: number;
  effects: Effect[];
  /** Radius around the target that the effects also reach. */
  area?: number;
  /** Spells are blocked by silence. Weapon strikes are not. */
  spell?: boolean;
  /** Uses per battle. Absent means unlimited. */
  charges?: number;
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
  /** Damage multiplier by type: below 1 resists, above 1 is a weakness. */
  resist?: Partial<Record<DamageType, number>>;
  /** A permanent companion unit fielded at the start of battle. */
  minion?: string;
  /** Named passive rules handled by the engine, such as 'stealth-on-hold'. */
  passives?: string[];
  /** A boss always drops gear, and better gear. */
  boss?: boolean | undefined;
  /** Always strikes the foe holding the most threat within reach. */
  fixates?: boolean | undefined;
}

export type StatusKind =
  | 'dot'
  | 'shield'
  | 'ward'
  | 'dr'
  | 'convert'
  | 'stun'
  | 'silence'
  | 'root'
  | 'slow'
  | 'haste'
  | 'taunt'
  | 'stealth'
  | 'glide'
  | 'transform'
  | 'braced';

export interface Status {
  kind: StatusKind;
  turns: number;
  amount?: number;
  dtype?: DamageType;
  sourceId?: string;
  substance?: WardSubstance;
  /** For convert: damage stored so far. For transform: the template to return to. */
  note?: string;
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
  /** Set on summons, minions and decoys. They vanish when their summoner falls. */
  summonerId?: string;
  /** Turns left before a summon or decoy vanishes. Absent means permanent. */
  expires?: number;
  decoy?: boolean;
  items?: string[];
  /** Uses spent of abilities that have charges. */
  spent?: Record<string, number>;
  /** Max HP lost for the rest of the battle (Necromancer's sacrifice). */
  hpSacrificed?: number;
}

export interface WildBeast {
  pos: Hex;
  templateId: string;
  /** The level a tamer needs. */
  level: number;
  /** A dragon answers only a tamer with the right talent. */
  dragon?: boolean;
  tamedBy?: Side;
}

export interface Order {
  unitId: string;
  /** Hexes to walk through, excluding the start. Empty means stay. */
  path: Hex[];
  abilityId?: string;
  targetId?: string;
  targetHex?: Hex;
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
  kind: 'rout' | 'capture' | 'no-losses' | 'turn-limit' | 'hero-survives' | 'hold' | 'hold-out' | 'spare';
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
  /** Turn ends in a row that the player has owned each supply point, for hold objectives. */
  holds: Record<string, number>;
  /** Battle-wide conditions. Sight and the reach of ranged abilities change with weather and the hour. */
  conditions?: Conditions;
  /** True when a second player commands the enemy side. */
  duel?: boolean;
  /** Multiplier on damage dealt by the enemy side, set for the mission and the hero's class. */
  enemyDamage?: number;
  /** At most one event per battle. It is announced one turn ahead and treats both sides alike. */
  twist?: Twist;
  portals: { a: Hex; b: Hex; side: Side; turns: number }[];
  terrainChanges: { hex: Hex; original: Terrain; turns: number }[];
  /** Wild beasts on the field. A Naturalist of the right level may tame one, and it then fights for that side. */
  wild?: WildBeast[];
  /** Hex keys the player's party has stood on, for portals. */
  visited: string[];
  nextId: number;
}

export interface BattleStats {
  attacksOrdered: number;
  attacksLanded: number;
  attacksWasted: number;
  playerLosses: number;
  enemyFallen: number;
  enemySurrendered: number;
  damageTaken: number;
  /** Enemy attacks that struck empty ground or a hidden target. */
  enemyAttacksWasted: number;
  enemyAttacksLanded: number;
  /** Player attacks that landed on a target another player unit had already hit that turn. */
  focusedAttacks: number;
  /** Turns spent by player units, and how many of those ended on ground that protects. */
  unitTurns: number;
  coverTurns: number;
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
      /** Which defence soaked the blow, so the report uses the word the effect was given under. */
      absorbedBy?: 'ward' | 'shield' | 'both';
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
  | { t: 'twist'; kind: TwistKind; phase: 'warning' | 'arrives' | 'ends' }
  | { t: 'fx'; fx: FxCode; unitId: string; targetId?: string; hex?: Hex; n?: number; name?: string }
  | { t: 'outcome'; outcome: 'victory' | 'defeat'; reason: string };

/** Codes for the less common effect events. The report turns each into a sentence. */
export type FxCode =
  | 'silenced'
  | 'hidden'
  | 'no-charges'
  | 'summon'
  | 'vanish'
  | 'decoy'
  | 'transform'
  | 'revert'
  | 'resurrect'
  | 'dispel'
  | 'terrain'
  | 'terrain-revert'
  | 'portal-open'
  | 'portal'
  | 'conjure'
  | 'rewind'
  | 'swap'
  | 'blink'
  | 'charge'
  | 'rest'
  | 'convert'
  | 'ward'
  | 'ward-break'
  | 'shield'
  | 'stealth'
  | 'revealed'
  | 'morale'
  | 'recoil'
  | 'drain'
  | 'fizzle'
  | 'dogged'
  | 'unmoved'
  | 'void-touched'
  | 'unfazed'
  | 'calm'
  | 'tame'
  | 'untamed';

export interface Conditions {
  /** Added to every unit's sight. */
  vision: number;
  /** Added to the range of every ability that reaches 2 hexes or more. */
  ranged: number;
}

export type TwistKind = 'storm' | 'nightfall' | 'reinforcements' | 'wagon' | 'fire';

export interface Twist {
  kind: TwistKind;
  /** The turn on which it takes effect. The warning comes at the end of the turn before. */
  turn: number;
  /** For a storm: how many turns it lasts. */
  turns?: number;
  /** For reinforcements: the unit each side receives. */
  ally?: string;
  foe?: string;
}
