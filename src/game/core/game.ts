import {
  activeUnits,
  getUnit,
  hasStatus,
  inEnemyZone,
  inSupply,
  isActive,
  moveAllowance,
  passable,
  surrounded,
  terrainAt,
  unitAt,
} from './board';
import { distance, eq, key, neighbours, offsetToAxial, stepAway, type Hex } from './hex';
import { hashSeed, Rng } from './rng';
import type { MissionData } from './schemas';
import {
  TERRAIN,
  TERRAIN_CODES,
  WARD_TABLE,
  type AbilityDef,
  type Conditions,
  type DamageType,
  type Difficulty,
  type Effect,
  type FxCode,
  type GameEvent,
  type GameState,
  type Order,
  type Side,
  type Status,
  type Twist,
  type Terrain,
  type Unit,
  type UnitTemplate,
} from './types';

export const RULES_VERSION = 3;
export const MAX_MORALE = 10;
export const ITEM_PREFIX = 'item:';

export interface Content {
  templates: Record<string, UnitTemplate>;
  /** Consumables. Each is an ability any unit holding the item may use once. */
  items?: Record<string, AbilityDef>;
}

/** A party member supplied by the character layer in place of the mission's default party. */
export interface PartyMember {
  templateId: string;
  name: string;
  hero?: boolean;
  /** Consumables carried into battle. */
  items?: string[];
  /** Added to starting morale. Presence sets it for companions. */
  morale?: number;
  /** The share of full HP this member starts with, for linked battles with no healing between them. */
  hp?: number;
  /** Down in an earlier linked battle. The member does not take the field. */
  out?: boolean;
}

export interface GameOptions {
  heroName?: string;
  /** Replaces the mission's default party, filling its start hexes in order. */
  party?: PartyMember[];
  /** Added to every enemy's starting morale. Negative values bring surrender sooner. */
  enemyMorale?: number;
  /** Weather and the hour, set by a Chronicler choice or a gambit. */
  conditions?: Partial<Conditions>;
  twist?: Twist;
  /** Percent added to starting HP, by side. A well-supplied party or a hungry garrison. */
  partyHpPct?: number;
  enemyHpPct?: number;
  /** Enemy HP multipliers by difficulty that replace the mission's own, set for the hero's class. */
  enemyHp?: Partial<Record<Difficulty, number>>;
  /** A second player's party in the enemy seat, for a duel. It replaces the mission's enemies and fights at full strength. */
  rival?: PartyMember[];
  /** Enemy damage multipliers by difficulty, set for the hero's class. */
  enemyDamage?: Partial<Record<Difficulty, number>>;
  /** Extra units that join the party at the start, placed beside its supply point. */
  allies?: string[];
}

/** The reach of an ability under the current weather. Melee is never shortened. */
export function reachOf(state: Pick<GameState, 'conditions'>, ab: Pick<AbilityDef, 'range'>): number {
  const delta = state.conditions?.ranged ?? 0;
  return ab.range >= 2 ? Math.max(1, ab.range + delta) : ab.range;
}

/** How far a unit sees under the current conditions. */
export function sightOf(state: Pick<GameState, 'conditions'>, vision: number): number {
  return Math.max(1, vision + (state.conditions?.vision ?? 0));
}

function hasPassive(content: Content, u: Unit, id: string): boolean {
  return content.templates[u.templateId]?.passives?.includes(id) ?? false;
}

const DIFF_RANK: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 2 };
const ENEMY_HP: Record<Difficulty, number> = { easy: 0.8, normal: 1.44, hard: 1.55 };
/** The fire twist: a unit caught in a burning wood loses this share of its full HP each turn, for this many turns. */
export const FIRE_SHARE = 0.08;
export const FIRE_TURNS = 3;

export function template(content: Content, u: Unit): UnitTemplate {
  const t = content.templates[u.templateId];
  if (!t) throw new Error(`Unknown unit template ${u.templateId}`);
  return t;
}

/** Look up an ability a unit may use: one from its template, or a consumable it carries. */
export function ability(content: Content, u: Unit, abilityId: string | undefined): AbilityDef | undefined {
  if (!abilityId) return undefined;
  if (abilityId.startsWith(ITEM_PREFIX)) {
    const itemId = abilityId.slice(ITEM_PREFIX.length);
    if (!u.items?.includes(itemId)) return undefined;
    const item = content.items?.[itemId];
    return item ? { ...item, id: abilityId } : undefined;
  }
  return template(content, u).abilities.find((a) => a.id === abilityId);
}

/** Every ability open to a unit right now, including consumables. */
export function abilitiesOf(content: Content, u: Unit): AbilityDef[] {
  const own = template(content, u).abilities;
  const items = [...new Set(u.items ?? [])].flatMap((id) => {
    const item = content.items?.[id];
    return item ? [{ ...item, id: ITEM_PREFIX + id }] : [];
  });
  return [...own, ...items];
}

export function chargesLeft(u: Unit, ab: AbilityDef): number {
  return ab.charges === undefined ? Infinity : ab.charges - (u.spent?.[ab.id] ?? 0);
}

function newUnit(state: Pick<GameState, 'nextId'>, t: UnitTemplate, side: Side, pos: Hex, hpScale: number, name?: string, hero = false): Unit {
  const hp = Math.max(1, Math.round(t.maxHp * hpScale));
  const id = `${side === 'player' ? 'p' : 'e'}${state.nextId++}`;
  return {
    id,
    templateId: t.id,
    name: name ?? t.name,
    side,
    isHero: hero,
    pos,
    hp,
    maxHp: hp,
    morale: MAX_MORALE,
    statuses: [],
    cooldowns: {},
    threat: 0,
    state: 'active',
  };
}

function freeHexNear(state: GameState, centre: Hex): Hex | undefined {
  const ring = neighbours(centre)
    .filter((h) => passable(state, h) && !unitAt(state, h))
    .sort((a, b) => a.r - b.r || a.q - b.q);
  return ring[0];
}

/**
 * Places on the field for a party larger than the mission was laid out for. A mission is laid out for four.
 * Each extra place is open ground that nothing else starts on, as near the first commander as can be.
 * Ties go to plain ground, then to the place furthest from the enemy, then by row and column, so every device picks the same.
 */
export function extraStarts(mission: MissionData, extra: number): [number, number][] {
  if (extra <= 0) return [];
  const spot = (at: readonly [number, number]): string => `${at[0]},${at[1]}`;
  const taken = new Set([...mission.party, ...mission.enemies, ...(mission.wild ?? []), ...mission.supply.filter((s) => s.side === 'enemy')].map((x) => spot(x.at)));
  const first = mission.party.find((slot) => slot.hero) ?? mission.party[0]!;
  const from = offsetToAxial(first.at[0], first.at[1]);
  const foes = mission.enemies.map((e) => offsetToAxial(e.at[0], e.at[1]));
  const open: { at: [number, number]; near: number; rough: number; foe: number }[] = [];
  mission.map.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      const kind = TERRAIN_CODES[ch];
      if (!kind || !TERRAIN[kind].passable || taken.has(spot([col, row]))) return;
      const h = offsetToAxial(col, row);
      open.push({ at: [col, row], near: distance(from, h), rough: TERRAIN[kind].cost, foe: Math.min(...foes.map((f) => distance(f, h))) });
    });
  });
  open.sort((a, b) => a.near - b.near || a.rough - b.rough || b.foe - a.foe || a.at[1] - b.at[1] || a.at[0] - b.at[0]);
  return open.slice(0, extra).map((x) => x.at);
}

/** The most who march in one party: the commander and nine companions. */
export const MAX_PARTY = 10;

/**
 * Enemy hit points added for each party member past the mission's own places, in percent.
 * A larger party hits harder and lasts longer, so the enemy host is sized to it.
 * Set by fighting the bot's orders with parties of four to ten: a larger party stays an advantage, and no mission becomes a walkover or a wall.
 * The enemy's damage stays as it is. Raising it loses the last missions for a party of ten, because the commander falls first.
 */
export const CROWD_ENEMY_HP_PCT = 30;

export function createGame(mission: MissionData, content: Content, difficulty: Difficulty, seed: number, opts: GameOptions = {}): GameState {
  const terrain: Record<string, Terrain> = {};
  const rows = mission.map.length;
  let cols = 0;
  mission.map.forEach((line, row) => {
    cols = Math.max(cols, line.length);
    [...line].forEach((ch, col) => {
      const t = TERRAIN_CODES[ch];
      if (t) terrain[key(offsetToAxial(col, row))] = t;
    });
  });

  const state: GameState = {
    rulesVersion: RULES_VERSION,
    missionId: mission.id,
    seed,
    difficulty,
    turn: 1,
    maxTurns: mission.maxTurns,
    map: { cols, rows, terrain },
    units: [],
    supply: mission.supply.map((s) => ({ id: s.id, owner: s.side, pos: offsetToAxial(s.at[0], s.at[1]), capturable: s.capturable })),
    objectives: mission.objectives.map((o) => ({ ...o })),
    outcome: 'ongoing',
    log: [],
    stats: { attacksOrdered: 0, attacksLanded: 0, attacksWasted: 0, playerLosses: 0, enemyFallen: 0, enemySurrendered: 0, damageTaken: 0, enemyAttacksWasted: 0, enemyAttacksLanded: 0, focusedAttacks: 0, unitTurns: 0, coverTurns: 0 },
    holds: {},
    conditions: { vision: opts.conditions?.vision ?? 0, ranged: opts.conditions?.ranged ?? 0 },
    ...(opts.twist ? { twist: { ...opts.twist } } : {}),
    ...(opts.rival ? { duel: true } : {}),
    ...(opts.enemyDamage?.[difficulty] !== undefined ? { enemyDamage: opts.enemyDamage[difficulty] } : {}),
    portals: [],
    terrainChanges: [],
    ...(mission.wild?.length ? { wild: mission.wild.map((w) => ({ pos: offsetToAxial(w.at[0], w.at[1]), templateId: w.templateId, level: w.level, ...(w.dragon ? { dragon: true } : {}) })) } : {}),
    visited: [],
    nextId: 0,
  };

  const need = (templateId: string): UnitTemplate => {
    const t = content.templates[templateId];
    if (!t) throw new Error(`Mission ${mission.id} uses unknown template ${templateId}`);
    return t;
  };

  // A party larger than the mission's own takes the mission's places first, then open ground near the commander.
  const crowd = Math.max(0, Math.min(MAX_PARTY, opts.party?.length ?? 0) - mission.party.length);
  const places: { at: readonly [number, number]; slot?: MissionData['party'][number] }[] = [...mission.party.map((slot) => ({ at: slot.at, slot })), ...extraStarts(mission, crowd).map((at) => ({ at }))];
  places.forEach(({ at, slot }, i) => {
    const custom = opts.party?.[i];
    if ((opts.party && !custom) || custom?.out) return;
    const templateId = custom?.templateId ?? slot?.templateId;
    if (!templateId) return;
    const t = need(templateId);
    const hero = custom ? (custom.hero ?? false) : (slot?.hero ?? false);
    const name = custom ? custom.name : hero && opts.heroName ? opts.heroName : slot?.name;
    const unit = newUnit(state, t, 'player', offsetToAxial(at[0], at[1]), 1 + (opts.partyHpPct ?? 0) / 100, name, hero);
    if (custom?.items?.length) unit.items = [...custom.items];
    if (custom?.morale) unit.morale = Math.max(4, MAX_MORALE + custom.morale);
    if (custom?.hp !== undefined) unit.hp = Math.max(1, Math.min(unit.maxHp, Math.round(unit.maxHp * custom.hp)));
    state.units.push(unit);
  });
  // The enemy host grows with each member who takes the field past the mission's own places. Promised reinforcements do not count.
  const crowdHp = 1 + (Math.max(0, state.units.length - mission.party.length) * CROWD_ENEMY_HP_PCT) / 100;
  // Reinforcements promised before the battle stand beside the party's own supply point.
  for (const id of opts.allies ?? []) {
    const home = state.supply.find((x) => x.owner === 'player');
    const spot = freeHexNear(state, home?.pos ?? state.units[0]?.pos ?? { q: 0, r: 0 });
    if (spot) state.units.push(newUnit(state, need(id), 'player', spot, 1));
  }
  state.nextId = 0;
  // A duel: the second player's party stands where the mission's enemies would.
  (opts.rival ?? []).forEach((member, i) => {
    const at = mission.enemies[i]?.at;
    if (!at) return;
    const unit = newUnit(state, need(member.templateId), 'enemy', offsetToAxial(at[0], at[1]), 1, member.name, member.hero ?? false);
    if (member.items?.length) unit.items = [...member.items];
    if (member.morale) unit.morale = Math.max(4, MAX_MORALE + member.morale);
    state.units.push(unit);
  });
  (opts.rival ? [] : mission.enemies)
    .filter((e) => DIFF_RANK[e.minDifficulty ?? 'easy'] <= DIFF_RANK[difficulty])
    .forEach((e) => {
      const unit = newUnit(state, need(e.templateId), 'enemy', offsetToAxial(e.at[0], e.at[1]), ENEMY_HP[difficulty] * (opts.enemyHp?.[difficulty] ?? mission.enemyHp?.[difficulty] ?? 1) * (1 + (opts.enemyHpPct ?? 0) / 100) * crowdHp, e.name);
      unit.morale = Math.max(3, Math.min(MAX_MORALE, MAX_MORALE + (opts.enemyMorale ?? 0)));
      state.units.push(unit);
    });
  state.nextId = state.units.length;

  // Number duplicate names so reports can tell units apart: Brigand 1, Brigand 2.
  const counts = new Map<string, number>();
  for (const u of state.units) counts.set(`${u.side}:${u.name}`, (counts.get(`${u.side}:${u.name}`) ?? 0) + 1);
  const used = new Map<string, number>();
  for (const u of state.units) {
    const k = `${u.side}:${u.name}`;
    if ((counts.get(k) ?? 0) > 1) {
      const n = (used.get(k) ?? 0) + 1;
      used.set(k, n);
      u.name = `${u.name} ${n}`;
    }
  }

  const seen = new Set<string>();
  for (const u of state.units) {
    const k = key(u.pos);
    if (seen.has(k)) throw new Error(`Mission ${mission.id}: two units start on ${k}`);
    const t = terrain[k];
    if (!t || !TERRAIN[t].passable) throw new Error(`Mission ${mission.id}: unit ${u.id} starts on impassable ${k}`);
    seen.add(k);
  }

  // Permanent minions take the field beside their masters.
  for (const master of [...state.units]) {
    const minionId = template(content, master).minion;
    if (!minionId) continue;
    const spot = freeHexNear(state, master.pos);
    if (!spot) continue;
    const m = newUnit(state, need(minionId), master.side, spot, master.side === 'enemy' && !opts.rival ? ENEMY_HP[difficulty] : 1);
    m.summonerId = master.id;
    state.units.push(m);
  }

  state.visited = activeUnits(state, 'player').map((u) => key(u.pos)).sort();
  return state;
}

export function initiative(content: Content, u: Unit, turn?: number): number {
  let i = template(content, u).initiative;
  // Light Step: a Dark Elf is quicker off the mark on the first turn only.
  if (turn === 1 && hasPassive(content, u, 'first-step')) i += 1;
  if (hasStatus(u, 'haste')) i += 3;
  if (hasStatus(u, 'slow')) i -= 3;
  return i;
}

export function defenceOf(content: Content, state: GameState, u: Unit): number {
  const t = terrainAt(state, u.pos);
  let d = template(content, u).defence + (t ? TERRAIN[t].defence : 0);
  if (hasStatus(u, 'braced')) d += hasPassive(content, u, 'stout-brace') ? 0.3 : 0.2;
  return Math.min(0.6, d);
}

export function isFlanked(state: GameState, attacker: Unit, target: Unit): boolean {
  return state.units.some(
    (o) => isActive(o) && !o.decoy && o.id !== attacker.id && o.side === attacker.side && distance(o.pos, target.pos) === 1,
  );
}

/** Damage one hit would deal right now, before wards and shields. Deterministic, so predictions are exact. */
export function hitDamage(
  content: Content,
  state: GameState,
  attacker: Unit,
  target: Unit,
  amount: number,
  dtype: DamageType = 'physical',
): { amount: number; flanked: boolean } {
  const flanked = isFlanked(state, attacker, target);
  const resist = template(content, target).resist?.[dtype] ?? 1;
  const dr = target.statuses.find((s) => s.kind === 'dr' && s.turns > 0);
  const muster = attacker.side === 'enemy' ? (state.enemyDamage ?? 1) : 1;
  const raw = amount * muster * (flanked ? 1.25 : 1) * (1 - defenceOf(content, state, target)) * resist * (1 - (dr?.amount ?? 0) / 100);
  return { amount: Math.max(1, Math.round(raw)), flanked };
}

/** A stealthed unit can be targeted by an enemy only from an adjacent hex. */
export function canTarget(source: Unit, target: Unit): boolean {
  if (source.side === target.side) return true;
  return !hasStatus(target, 'stealth') || distance(source.pos, target.pos) <= 1;
}

/** Normalise and sanity-check an order set for one side. Unknown, duplicate or foreign orders are dropped. */
export function sanitiseOrders(state: GameState, side: Side, orders: Order[]): Order[] {
  const seen = new Set<string>();
  const out: Order[] = [];
  for (const o of orders) {
    const u = getUnit(state, o.unitId);
    if (!u || u.side !== side || !isActive(u) || seen.has(u.id)) continue;
    seen.add(u.id);
    const clean: Order = { unitId: o.unitId, path: o.path.slice(0, 12).map((h) => ({ q: h.q, r: h.r })) };
    if (o.abilityId && !u.decoy) {
      clean.abilityId = o.abilityId;
      if (o.targetId) clean.targetId = o.targetId;
      if (o.targetHex) clean.targetHex = { q: o.targetHex.q, r: o.targetHex.r };
    }
    out.push(clean);
  }
  return out;
}

interface Ctx {
  content: Content;
  state: GameState;
  events: GameEvent[];
  acted: Set<string>;
  /** Positions, HP and state at the start of the turn, for rewind. */
  turnStart: Map<string, { pos: Hex; hp: number; state: Unit['state'] }>;
  /** Damage dealt by the ability now resolving, for recoil and drain. */
  abilityDamage: number;
  /** Which player units have struck each enemy this turn, to count concentrated attacks. */
  struck: Map<string, Set<string>>;
}

const LINGERING: Status['kind'][] = ['stun', 'silence', 'root', 'slow', 'haste', 'taunt'];
const BENEFICIAL: Status['kind'][] = ['shield', 'ward', 'dr', 'convert', 'haste', 'stealth', 'glide'];
const NO_STACK_REPORT: Status['kind'][] = ['braced'];

function fx(ctx: Ctx, code: FxCode, unitId: string, extra: { targetId?: string; hex?: Hex; n?: number; name?: string } = {}): void {
  ctx.events.push({ t: 'fx', fx: code, unitId, ...extra });
}

function addStatus(ctx: Ctx, target: Unit, status: Status): void {
  const s = { ...status };
  // A status landing on a unit that already acted this turn must still bite next turn.
  if (LINGERING.includes(s.kind) && ctx.acted.has(target.id)) s.turns += 1;
  const existing = target.statuses.find((x) => x.kind === s.kind && x.kind !== 'dot');
  if (existing) {
    existing.turns = Math.max(existing.turns, s.turns);
    if (s.amount !== undefined) existing.amount = Math.max(existing.amount ?? 0, s.amount);
    if (s.sourceId) existing.sourceId = s.sourceId;
    if (s.substance) existing.substance = s.substance;
  } else {
    target.statuses.push(s);
  }
  if (!NO_STACK_REPORT.includes(s.kind)) ctx.events.push({ t: 'status', targetId: target.id, kind: s.kind, turns: status.turns });
}

function vanish(ctx: Ctx, u: Unit): void {
  u.state = 'fallen';
  u.hp = 0;
  fx(ctx, 'vanish', u.id);
}

function fall(ctx: Ctx, u: Unit, byId?: string): void {
  u.state = 'fallen';
  u.hp = 0;
  ctx.events.push({ t: 'fall', unitId: u.id, byId });
  if (!u.summonerId) {
    if (u.side === 'player') ctx.state.stats.playerLosses++;
    else ctx.state.stats.enemyFallen++;
    for (const ally of activeUnits(ctx.state, u.side)) {
      // Resolve halves morale loss, so a single point rounds down to nothing.
      if (distance(ally.pos, u.pos) <= 2 && !hasPassive(ctx.content, ally, 'resolve') && !hasPassive(ctx.content, ally, 'unaware')) ally.morale = Math.max(0, ally.morale - 1);
    }
  }
  for (const s of ctx.state.units) {
    if (isActive(s) && s.summonerId === u.id) vanish(ctx, s);
  }
}

function dealDamage(ctx: Ctx, source: Unit | undefined, target: Unit, amount: number, dtype: DamageType, flanked: boolean, isDot = false): void {
  let remaining = amount;
  let absorbed = 0;
  let wardSoak = 0;
  let shieldSoak = 0;

  const ward = target.statuses.find((s) => s.kind === 'ward' && s.turns > 0 && (s.amount ?? 0) > 0);
  if (ward?.substance) {
    const table = WARD_TABLE[ward.substance];
    const strong = table.strong.includes(dtype);
    const weak = table.weak.includes(dtype);
    // Strong: blunts 90% at half the wear. Weak: soaks one for one but wears at double. Neutral: one for one.
    const want = strong ? Math.round(remaining * 0.9) : remaining;
    const wearPer = strong ? 0.5 : weak ? 2 : 1;
    const soak = Math.min(want, Math.floor((ward.amount ?? 0) / wearPer));
    ward.amount = Math.max(0, (ward.amount ?? 0) - Math.ceil(soak * wearPer));
    if (weak) ward.amount = Math.max(0, ward.amount - Math.ceil(remaining * 0.5));
    remaining -= soak;
    absorbed += soak;
    wardSoak = soak;
    if ((ward.amount ?? 0) <= 0) {
      target.statuses = target.statuses.filter((s) => s !== ward);
      fx(ctx, 'ward-break', target.id);
    }
  }
  const shield = target.statuses.find((s) => s.kind === 'shield' && s.turns > 0 && (s.amount ?? 0) > 0);
  if (shield && remaining > 0) {
    const soak = Math.min(shield.amount ?? 0, remaining);
    shield.amount = (shield.amount ?? 0) - soak;
    remaining -= soak;
    absorbed += soak;
    shieldSoak = soak;
    if ((shield.amount ?? 0) <= 0) target.statuses = target.statuses.filter((s) => s !== shield);
  }
  const convert = isDot ? undefined : target.statuses.find((s) => s.kind === 'convert' && s.turns > 0);
  if (convert && remaining > 0) {
    const over = Math.max(1, convert.amount ?? 3);
    target.statuses.push({ kind: 'dot', turns: over, amount: Math.max(1, Math.ceil(remaining / over)), dtype, sourceId: source?.id });
    fx(ctx, 'convert', target.id, { n: remaining });
    if (source) source.threat += remaining;
    ctx.abilityDamage += remaining;
    return;
  }

  if (remaining >= target.hp && hasPassive(ctx.content, target, 'dogged') && !target.spent?.dogged) {
    target.spent = { ...(target.spent ?? {}), dogged: 1 };
    remaining = Math.max(0, target.hp - 1);
    fx(ctx, 'dogged', target.id);
  }
  target.hp = Math.max(0, target.hp - remaining);
  ctx.abilityDamage += remaining;
  if (target.side === 'player') ctx.state.stats.damageTaken += remaining;
  if (source) source.threat += remaining + absorbed;
  ctx.events.push({ t: 'damage', sourceId: source?.id ?? '', targetId: target.id, amount: remaining, absorbed, ...(absorbed > 0 ? { absorbedBy: wardSoak > 0 && shieldSoak > 0 ? ('both' as const) : wardSoak > 0 ? ('ward' as const) : ('shield' as const) } : {}), dtype, flanked });
  if (target.hp <= 0) fall(ctx, target, source?.id);
}

function transformInto(ctx: Ctx, u: Unit, templateId: string, turns: number): void {
  const { content } = ctx;
  const current = u.statuses.find((s) => s.kind === 'transform');
  const originalId = current?.note ?? u.templateId;
  const revert = templateId === '' || templateId === originalId;
  const nextId = revert ? originalId : templateId;
  const next = content.templates[nextId];
  if (!next) return;
  const ratio = u.hp / u.maxHp;
  u.statuses = u.statuses.filter((s) => s.kind !== 'transform');
  u.templateId = nextId;
  u.maxHp = Math.max(1, next.maxHp - (u.hpSacrificed ?? 0));
  u.hp = Math.max(1, Math.round(u.maxHp * ratio));
  if (revert) fx(ctx, 'revert', u.id);
  else {
    u.statuses.push({ kind: 'transform', turns, note: originalId });
    fx(ctx, 'transform', u.id, { name: next.name });
  }
}

/** Harmful effects land on enemies, helpful ones on allies. Used to split an area ability. */
function effectSide(e: Effect): 'foe' | 'friend' | 'either' {
  switch (e.kind) {
    case 'damage':
    case 'dot':
    case 'stun':
    case 'silence':
    case 'root':
    case 'slow':
    case 'knockback':
    case 'dispel':
    case 'morale':
    case 'taunt':
      return 'foe';
    case 'heal':
    case 'shield':
    case 'ward':
    case 'dr':
    case 'convert':
    case 'haste':
    case 'cleanse':
    case 'stealth':
      return 'friend';
    default:
      return 'either';
  }
}

function applyEffect(ctx: Ctx, caster: Unit, target: Unit | undefined, hex: Hex, effect: Effect): void {
  const { content, state } = ctx;
  const live = target && isActive(target) ? target : undefined;
  switch (effect.kind) {
    case 'damage': {
      if (!live) return;
      const hit = hitDamage(content, state, caster, live, effect.amount, effect.dtype);
      dealDamage(ctx, caster, live, hit.amount, effect.dtype, hit.flanked);
      return;
    }
    case 'heal': {
      if (!live) return;
      const amount = Math.min(effect.amount, live.maxHp - live.hp);
      live.hp += amount;
      caster.threat += Math.ceil(amount / 2);
      ctx.events.push({ t: 'heal', sourceId: caster.id, targetId: live.id, amount });
      return;
    }
    case 'dot':
      if (live) addStatus(ctx, live, { kind: 'dot', turns: effect.turns, amount: effect.amount, dtype: effect.dtype, sourceId: caster.id });
      return;
    case 'shield':
      if (live) {
        addStatus(ctx, live, { kind: 'shield', turns: effect.turns, amount: effect.amount });
        fx(ctx, 'shield', live.id, { n: effect.amount });
      }
      return;
    case 'ward':
      if (!live) return;
      live.statuses = live.statuses.filter((s) => s.kind !== 'ward');
      live.statuses.push({ kind: 'ward', turns: effect.turns, amount: effect.amount, substance: effect.substance });
      fx(ctx, 'ward', live.id, { name: effect.substance, n: effect.amount });
      return;
    case 'dr':
      if (live) addStatus(ctx, live, { kind: 'dr', turns: effect.turns, amount: effect.percent });
      return;
    case 'convert':
      if (live) addStatus(ctx, live, { kind: 'convert', turns: effect.turns, amount: effect.over });
      return;
    case 'stun':
    case 'silence':
    case 'root':
    case 'slow':
    case 'haste':
      if (live) addStatus(ctx, live, { kind: effect.kind, turns: effect.turns, sourceId: caster.id });
      return;
    case 'stealth':
      // The dogs give her away: stealth never takes on a unit with Yappers.
      if (live && !hasPassive(ctx.content, live, 'yappers')) {
        addStatus(ctx, live, { kind: 'stealth', turns: effect.turns });
        fx(ctx, 'stealth', live.id);
      }
      return;
    case 'taunt': {
      caster.threat += 30;
      const victims = !live || live.id === caster.id ? activeUnits(state).filter((e) => e.side !== caster.side && distance(e.pos, caster.pos) <= 3) : [live];
      for (const v of victims) addStatus(ctx, v, { kind: 'taunt', turns: effect.turns, sourceId: caster.id });
      return;
    }
    case 'cleanse': {
      if (!live) return;
      const dots = live.statuses.filter((s) => s.kind === 'dot');
      const removeSet = new Set(dots.slice(0, effect.amount));
      live.statuses = live.statuses.filter((s) => !removeSet.has(s));
      ctx.events.push({ t: 'cleanse', targetId: live.id, removed: removeSet.size });
      return;
    }
    case 'dispel': {
      if (!live) return;
      const good = live.statuses.filter((s) => BENEFICIAL.includes(s.kind));
      const removeSet = new Set(good.slice(0, effect.amount));
      live.statuses = live.statuses.filter((s) => !removeSet.has(s));
      fx(ctx, 'dispel', caster.id, { targetId: live.id, n: removeSet.size });
      return;
    }
    case 'knockback': {
      if (!live) return;
      if (hasPassive(content, live, 'stoneblood')) {
        fx(ctx, 'unmoved', live.id);
        return;
      }
      for (let i = 0; i < effect.hexes; i++) {
        const dest = stepAway(caster.pos, live.pos);
        if (!passable(state, dest) || unitAt(state, dest)) break;
        live.pos = dest;
        ctx.events.push({ t: 'knockback', targetId: live.id, to: dest });
      }
      return;
    }
    case 'swap': {
      if (!live || live.id === caster.id) return;
      const a = caster.pos;
      caster.pos = live.pos;
      live.pos = a;
      fx(ctx, 'swap', caster.id, { targetId: live.id });
      return;
    }
    case 'summon':
    case 'minion':
    case 'decoy': {
      const spot = passable(state, hex) && !unitAt(state, hex) ? hex : freeHexNear(state, caster.pos);
      if (!spot) {
        fx(ctx, 'fizzle', caster.id);
        return;
      }
      if (effect.kind === 'minion' && state.units.some((x) => isActive(x) && x.summonerId === caster.id && x.templateId === effect.templateId)) return;
      const t = effect.kind === 'decoy' ? template(content, caster) : content.templates[effect.templateId];
      if (!t) return;
      const u = newUnit(state, t, caster.side, spot, 1, effect.kind === 'decoy' ? (caster.side === 'player' ? `${caster.name}'s double` : caster.name) : undefined);
      u.summonerId = caster.id;
      if (effect.kind === 'summon' && effect.turns > 0) u.expires = effect.turns;
      if (effect.kind === 'decoy') {
        u.decoy = true;
        u.hp = 1;
        u.expires = effect.turns;
      }
      state.units.push(u);
      fx(ctx, effect.kind === 'decoy' ? 'decoy' : 'summon', caster.id, { targetId: u.id, hex: spot, name: t.name });
      return;
    }
    case 'transform':
      transformInto(ctx, live ?? caster, effect.templateId, effect.turns);
      return;
    case 'resurrect': {
      if (!target || target.state !== 'fallen' || target.side !== caster.side || target.summonerId) return;
      const spot = !unitAt(state, target.pos) ? target.pos : freeHexNear(state, target.pos);
      if (!spot) {
        fx(ctx, 'fizzle', caster.id);
        return;
      }
      if (effect.hpCostFraction > 0) {
        const cost = Math.floor(caster.hp * effect.hpCostFraction);
        caster.hp = Math.max(1, caster.hp - cost);
        caster.maxHp = Math.max(1, caster.maxHp - cost);
        caster.hpSacrificed = (caster.hpSacrificed ?? 0) + cost;
      }
      target.state = 'active';
      target.pos = spot;
      target.hp = Math.max(1, Math.round(target.maxHp * effect.fraction));
      target.statuses = [];
      target.morale = Math.max(5, target.morale);
      if (target.side === 'player') state.stats.playerLosses = Math.max(0, state.stats.playerLosses - 1);
      fx(ctx, 'resurrect', caster.id, { targetId: target.id, n: target.hp });
      return;
    }
    case 'terrain': {
      const current = terrainAt(state, hex);
      if (!current) return;
      if (!TERRAIN[effect.terrain].passable && unitAt(state, hex)) {
        fx(ctx, 'fizzle', caster.id);
        return;
      }
      if (!state.terrainChanges.some((c) => eq(c.hex, hex))) state.terrainChanges.push({ hex, original: current, turns: effect.turns });
      state.map.terrain[key(hex)] = effect.terrain;
      fx(ctx, 'terrain', caster.id, { hex, name: effect.terrain });
      return;
    }
    case 'portal': {
      if (caster.side === 'player' && !state.visited.includes(key(hex))) {
        fx(ctx, 'fizzle', caster.id);
        return;
      }
      state.portals.push({ a: caster.pos, b: hex, side: caster.side, turns: effect.turns });
      fx(ctx, 'portal-open', caster.id, { hex });
      return;
    }
    case 'conjure': {
      const holder = live ?? caster;
      holder.items = [...(holder.items ?? []), ...Array.from({ length: effect.count }, () => effect.itemId)].slice(0, 4);
      fx(ctx, 'conjure', caster.id, { targetId: holder.id, name: content.items?.[effect.itemId]?.name ?? effect.itemId });
      return;
    }
    case 'rewind': {
      if (!target) return;
      const snap = ctx.turnStart.get(target.id);
      if (!snap || snap.state !== 'active') return;
      const occupant = unitAt(state, snap.pos);
      if (occupant && occupant.id !== target.id) {
        fx(ctx, 'fizzle', caster.id);
        return;
      }
      if (target.state === 'fallen' && target.side === 'player') state.stats.playerLosses = Math.max(0, state.stats.playerLosses - 1);
      target.state = 'active';
      target.pos = snap.pos;
      target.hp = Math.min(target.maxHp, snap.hp);
      fx(ctx, 'rewind', caster.id, { targetId: target.id });
      return;
    }
    case 'movement': {
      if (effect.mode === 'glide') {
        addStatus(ctx, live ?? caster, { kind: 'glide', turns: effect.turns });
        return;
      }
      if (effect.mode === 'blink') {
        if (!passable(state, hex) || unitAt(state, hex)) {
          fx(ctx, 'fizzle', caster.id);
          return;
        }
        caster.pos = hex;
        fx(ctx, 'blink', caster.id, { hex });
        return;
      }
      if (!live) return;
      const spots = neighbours(live.pos)
        .filter((h) => passable(state, h) && !unitAt(state, h))
        .sort((a, b) => distance(a, caster.pos) - distance(b, caster.pos) || a.r - b.r || a.q - b.q);
      if (distance(caster.pos, live.pos) > 1 && spots[0]) {
        caster.pos = spots[0];
        fx(ctx, 'charge', caster.id, { targetId: live.id, hex: spots[0] });
      }
      return;
    }
    case 'rest':
      caster.statuses.push({ kind: 'stun', turns: effect.turns + 1, sourceId: caster.id });
      fx(ctx, 'rest', caster.id, { n: effect.turns });
      return;
    case 'tame': {
      const beast = state.wild?.find((w) => !w.tamedBy && w.pos.q === hex.q && w.pos.r === hex.r);
      const t = beast ? content.templates[beast.templateId] : undefined;
      if (!beast || !t) {
        fx(ctx, 'fizzle', caster.id, { name: 'Tame' });
        return;
      }
      // The beast judges the tamer: level first, and a dragon wants the talent as well.
      if (effect.level < beast.level || (beast.dragon && !hasPassive(content, caster, 'dragon-speaker'))) {
        fx(ctx, 'untamed', caster.id, { hex, name: t.name, n: beast.level });
        return;
      }
      const spot = !unitAt(state, hex) ? hex : freeHexNear(state, hex);
      if (!spot) {
        fx(ctx, 'fizzle', caster.id, { name: 'Tame' });
        return;
      }
      const u = newUnit(state, t, caster.side, spot, 1);
      u.summonerId = caster.id;
      state.units.push(u);
      beast.tamedBy = caster.side;
      fx(ctx, 'tame', caster.id, { targetId: u.id, hex: spot, name: t.name });
      return;
    }
    case 'calm':
      // The grudge is forgotten: every foe's threat falls to nothing.
      for (const x of activeUnits(state)) if (x.side !== caster.side) x.threat = 0;
      fx(ctx, 'calm', caster.id);
      return;
    case 'morale':
      if (live && hasPassive(content, live, 'unaware')) {
        fx(ctx, 'unfazed', live.id);
        return;
      }
      if (live && !live.isHero) {
        const loss = hasPassive(content, live, 'resolve') ? Math.ceil(effect.amount / 2) : effect.amount;
        live.morale = Math.max(0, live.morale - loss);
        fx(ctx, 'morale', live.id, { n: Math.min(MAX_MORALE, live.morale) });
      }
      return;
    case 'recoil': {
      const amount = Math.round(ctx.abilityDamage * effect.fraction);
      if (amount > 0 && isActive(caster)) {
        caster.hp = Math.max(1, caster.hp - amount);
        fx(ctx, 'recoil', caster.id, { n: amount });
      }
      return;
    }
    case 'drain': {
      const amount = Math.min(Math.round(ctx.abilityDamage * effect.fraction), caster.maxHp - caster.hp);
      if (amount > 0 && isActive(caster)) {
        caster.hp += amount;
        fx(ctx, 'drain', caster.id, { n: amount });
      }
      return;
    }
  }
}

function stepCost(state: GameState, u: Unit, t: Terrain): number {
  return hasStatus(u, 'glide') ? 1 : TERRAIN[t].cost;
}

function resolveMove(ctx: Ctx, u: Unit, path: Hex[]): void {
  const { state, content } = ctx;
  let budget = moveAllowance(u, template(content, u).move);
  const from = u.pos;
  const gliding = hasStatus(u, 'glide');
  let cur = u.pos;
  let lastSolid = u.pos;
  for (const step of path) {
    if (distance(cur, step) !== 1) break;
    const t = terrainAt(state, step);
    const crossable = t !== undefined && (TERRAIN[t].passable || (gliding && t === 'water'));
    if (!t || !crossable || stepCost(state, u, t) > budget) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: lastSolid, reason: 'terrain' });
      break;
    }
    const occ = unitAt(state, step);
    if (occ) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: lastSolid, byId: occ.id, reason: 'occupied' });
      break;
    }
    budget -= stepCost(state, u, t);
    cur = step;
    if (TERRAIN[t].passable) lastSolid = step;
    if (!gliding && inEnemyZone(state, cur, u.side) && step !== path[path.length - 1]) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: cur, reason: 'zone' });
      break;
    }
  }
  // A glider may cross water but must land on solid ground.
  u.pos = lastSolid;
  if (!eq(from, u.pos)) {
    ctx.events.push({ t: 'move', unitId: u.id, from, to: u.pos });
    const portal = state.portals.find((p) => p.side === u.side && (eq(p.a, u.pos) || eq(p.b, u.pos)));
    if (portal) {
      const exit = eq(portal.a, u.pos) ? portal.b : portal.a;
      if (passable(state, exit) && !unitAt(state, exit)) {
        u.pos = exit;
        fx(ctx, 'portal', u.id, { hex: exit });
      }
    }
  }
  if (u.side === 'player' && !state.visited.includes(key(u.pos))) state.visited.push(key(u.pos));
}

function fail(ctx: Ctx, u: Unit, ab: AbilityDef, event: GameEvent): void {
  ctx.events.push(event);
  wasted(ctx.state, u, ab);
}

/** Count an attack that found nothing, for the score and for the Chronicler's memory. */
function wasted(state: GameState, u: Unit, ab: AbilityDef): void {
  if (ab.target !== 'enemy') return;
  if (u.side === 'player') state.stats.attacksWasted++;
  else if (!u.summonerId) state.stats.enemyAttacksWasted++;
}

function resolveAbility(ctx: Ctx, u: Unit, order: Order): void {
  const { state, content } = ctx;
  const ab = ability(content, u, order.abilityId);
  if (!ab) return;
  if ((u.cooldowns[ab.id] ?? 0) > 0) return;
  if (chargesLeft(u, ab) <= 0) {
    fx(ctx, 'no-charges', u.id, { name: ab.name });
    return;
  }
  if (u.side === 'player' && ab.target === 'enemy') state.stats.attacksOrdered++;
  if (ab.spell && hasStatus(u, 'silence')) {
    fx(ctx, 'silenced', u.id, { name: ab.name });
    wasted(state, u, ab);
    return;
  }

  let target: Unit | undefined;
  let centre: Hex;
  if (ab.target === 'self') {
    target = u;
    centre = u.pos;
  } else if (ab.target === 'hex') {
    if (!order.targetHex || !terrainAt(state, order.targetHex)) return;
    centre = order.targetHex;
    if (distance(u.pos, centre) > reachOf(state, ab)) {
      fx(ctx, 'fizzle', u.id, { name: ab.name });
      return;
    }
  } else {
    target = order.targetId ? getUnit(state, order.targetId) : undefined;
    if (ab.target === 'enemy') {
      const taunt = u.statuses.find((s) => s.kind === 'taunt' && s.turns > 0 && s.sourceId);
      const taunter = taunt?.sourceId ? getUnit(state, taunt.sourceId) : undefined;
      if (taunter && isActive(taunter) && taunter.id !== target?.id && distance(u.pos, taunter.pos) <= reachOf(state, ab)) {
        ctx.events.push({ t: 'taunted', unitId: u.id, byId: taunter.id });
        target = taunter;
      }
    }
    const rewinding = ab.effects.some((e) => e.kind === 'rewind');
    const wantFallen = ab.target === 'fallen-ally';
    const usable = target && (wantFallen ? target.state === 'fallen' : isActive(target) || (rewinding && target.state === 'fallen'));
    if (!target || !usable) {
      fail(ctx, u, ab, { t: 'target-gone', unitId: u.id, abilityId: ab.id, targetId: order.targetId ?? '' });
      return;
    }
    const wantSide = ab.target === 'enemy' ? (u.side === 'player' ? 'enemy' : 'player') : u.side;
    if (target.side !== wantSide) return;
    if (distance(u.pos, target.pos) > reachOf(state, ab)) {
      fail(ctx, u, ab, { t: 'out-of-range', unitId: u.id, abilityId: ab.id, targetId: target.id });
      return;
    }
    if (!canTarget(u, target)) {
      fx(ctx, 'hidden', u.id, { targetId: target.id });
      wasted(state, u, ab);
      return;
    }
    centre = target.pos;
  }

  ctx.events.push({ t: 'ability', unitId: u.id, abilityId: ab.id, targetId: target?.id ?? u.id });
  if (u.side === 'player' && ab.target === 'enemy') {
    state.stats.attacksLanded++;
    if (target) {
      const by = ctx.struck.get(target.id) ?? new Set<string>();
      if (by.size > 0 && !by.has(u.id)) state.stats.focusedAttacks++;
      by.add(u.id);
      ctx.struck.set(target.id, by);
    }
  }
  if (u.side === 'enemy' && ab.target === 'enemy' && !u.summonerId) state.stats.enemyAttacksLanded++;
  ctx.abilityDamage = 0;

  const area = ab.area ?? 0;
  const inArea = area > 0 || ab.target === 'hex' ? state.units.filter((x) => isActive(x) && distance(x.pos, centre) <= area) : [];
  for (const effect of ab.effects) {
    if (!isActive(u) && effect.kind !== 'recoil') break;
    const side = effectSide(effect);
    if (side === 'either' || (area === 0 && ab.target !== 'hex')) {
      applyEffect(ctx, u, target, centre, effect);
      continue;
    }
    const victims = inArea.filter((x) => (side === 'foe' ? x.side !== u.side : x.side === u.side));
    for (const v of victims) applyEffect(ctx, u, v, centre, effect);
  }

  if (ab.target === 'enemy' && hasStatus(u, 'stealth')) {
    u.statuses = u.statuses.filter((s) => s.kind !== 'stealth');
    fx(ctx, 'revealed', u.id);
  }
  if (ab.cooldown > 0) {
    if (ab.spell && hasPassive(content, u, 'void-touched') && !u.spent?.['void-touched']) {
      u.spent = { ...(u.spent ?? {}), 'void-touched': 1 };
      fx(ctx, 'void-touched', u.id, { name: ab.name });
    } else {
      u.cooldowns[ab.id] = ab.cooldown + 1;
    }
  }
  if (ab.charges !== undefined) u.spent = { ...(u.spent ?? {}), [ab.id]: (u.spent?.[ab.id] ?? 0) + 1 };
  if (ab.id.startsWith(ITEM_PREFIX) && u.items) {
    const idx = u.items.indexOf(ab.id.slice(ITEM_PREFIX.length));
    if (idx >= 0) u.items = u.items.filter((_, i) => i !== idx);
  }
}

function applyPassives(ctx: Ctx, orders: Map<string, Order>): void {
  const { state, content } = ctx;
  for (const u of activeUnits(state)) {
    const passives = template(content, u).passives ?? [];
    const o = orders.get(u.id);
    const held = !o || o.path.length === 0;
    const terr = terrainAt(state, u.pos);
    // Scout: holding position for a full turn grants stealth. Brush grants it at once.
    if (passives.includes('stealth-on-hold') && !hasStatus(u, 'stealth')) {
      const attacked = o?.abilityId ? ability(content, u, o.abilityId)?.target === 'enemy' : false;
      if ((held && !attacked) || terr === 'brush') {
        u.statuses.push({ kind: 'stealth', turns: 3 });
        fx(ctx, 'stealth', u.id);
      }
    }
    // Yappers: the dogs bark at anything hidden within two hexes, and it is hidden no longer.
    if (passives.includes('yappers')) {
      for (const foe of activeUnits(state)) {
        if (foe.side === u.side || !hasStatus(foe, 'stealth') || distance(foe.pos, u.pos) > 2) continue;
        foe.statuses = foe.statuses.filter((s) => s.kind !== 'stealth');
        fx(ctx, 'revealed', foe.id);
      }
    }
    // Forgeborn self-repair and similar.
    if (passives.includes('regen') && u.hp < u.maxHp) {
      const amount = Math.min(2, u.maxHp - u.hp);
      u.hp += amount;
      ctx.events.push({ t: 'heal', sourceId: u.id, targetId: u.id, amount });
    }
  }
}

function endOfTurn(ctx: Ctx, orders: Map<string, Order>): void {
  const { state, content } = ctx;
  for (const s of state.supply) {
    if (!s.capturable) continue;
    const occ = unitAt(state, s.pos);
    if (occ && occ.side !== s.owner && !occ.decoy) {
      s.owner = occ.side;
      ctx.events.push({ t: 'capture', supplyId: s.id, side: occ.side });
    }
  }
  // Hold objectives count turn ends in a row with the point in the player's hands.
  for (const s of state.supply) if (s.capturable) state.holds[s.id] = s.owner === 'player' ? (state.holds[s.id] ?? 0) + 1 : 0;
  for (const u of activeUnits(state, 'player')) {
    if (u.summonerId || u.decoy) continue;
    state.stats.unitTurns++;
    const ground = terrainAt(state, u.pos);
    if (ground && TERRAIN[ground].defence > 0) state.stats.coverTurns++;
  }
  applyPassives(ctx, orders);
  for (const u of activeUnits(state)) {
    if (u.summonerId) continue;
    const supplied = inSupply(state, u);
    const ringed = surrounded(state, u);
    // Blissfully unaware: the unit never notices that things are going badly.
    const loss = hasPassive(content, u, 'unaware') ? 0 : hasPassive(content, u, 'resolve') ? 1 : 2;
    if (!supplied) {
      u.morale -= loss;
      ctx.events.push({ t: 'supply', unitId: u.id, inSupply: false });
    }
    if (ringed) {
      u.morale -= loss;
      ctx.events.push({ t: 'surrounded', unitId: u.id });
    }
    if (supplied && !ringed && u.morale < MAX_MORALE) u.morale += 1;
    if (u.isHero) u.morale = Math.max(1, u.morale);
    if (!supplied || ringed) ctx.events.push({ t: 'morale', unitId: u.id, morale: Math.max(0, u.morale) });
  }
  for (const u of activeUnits(state)) {
    if (u.morale <= 0 && !u.isHero && !u.summonerId) {
      u.state = 'surrendered';
      u.morale = 0;
      ctx.events.push({ t: 'surrender', unitId: u.id });
      if (u.side === 'enemy') state.stats.enemySurrendered++;
      else state.stats.playerLosses++;
      for (const s of state.units) if (isActive(s) && s.summonerId === u.id) vanish(ctx, s);
    }
  }
  for (const u of state.units) {
    for (const ab of Object.keys(u.cooldowns)) {
      const left = (u.cooldowns[ab] ?? 0) - 1;
      if (left <= 0) delete u.cooldowns[ab];
      else u.cooldowns[ab] = left;
    }
    if (!isActive(u)) continue;
    const expiring = u.statuses.find((s) => s.kind === 'transform' && s.turns <= 1);
    u.statuses = u.statuses
      .map((s) => (s.kind === 'dot' ? s : { ...s, turns: s.turns - 1 }))
      .filter((s) => (s.turns > 0 || s.kind === 'transform') && s.kind !== 'braced');
    if (expiring) transformInto(ctx, u, '', 0);
    u.threat = Math.floor(u.threat * 0.8);
    if (u.expires !== undefined) {
      u.expires -= 1;
      if (u.expires <= 0) vanish(ctx, u);
    }
  }
  state.portals = state.portals.map((p) => ({ ...p, turns: p.turns - 1 })).filter((p) => p.turns > 0);
  for (const c of state.terrainChanges) {
    c.turns -= 1;
    if (c.turns <= 0 && !(unitAt(state, c.hex) && !TERRAIN[c.original].passable)) {
      state.map.terrain[key(c.hex)] = c.original;
      ctx.events.push({ t: 'fx', fx: 'terrain-revert', unitId: '', hex: c.hex });
    }
  }
  state.terrainChanges = state.terrainChanges.filter((c) => c.turns > 0);
  applyTwist(ctx);
}

/** The battle's one event. Warned at the end of the turn before it lands, and the same for both sides. */
function applyTwist(ctx: Ctx): void {
  const { state, content } = ctx;
  const tw = state.twist;
  if (!tw) return;
  const cond = (state.conditions ??= { vision: 0, ranged: 0 });
  if (state.turn === tw.turn - 2) ctx.events.push({ t: 'twist', kind: tw.kind, phase: 'warning' });
  if (state.turn === tw.turn - 1) {
    ctx.events.push({ t: 'twist', kind: tw.kind, phase: 'arrives' });
    if (tw.kind === 'storm') cond.ranged -= 1;
    if (tw.kind === 'nightfall') cond.vision -= 1;
    if (tw.kind === 'wagon') {
      for (const u of activeUnits(state)) {
        const amount = Math.min(Math.round(u.maxHp * 0.25), u.maxHp - u.hp);
        if (amount <= 0) continue;
        u.hp += amount;
        ctx.events.push({ t: 'heal', sourceId: u.id, targetId: u.id, amount });
      }
    }
    if (tw.kind === 'fire') {
      // Every wood and thicket burns. Whoever stands in one is set alight, and the cover is gone for good.
      const burning = new Set<string>();
      for (const [k, terrain] of Object.entries(state.map.terrain)) {
        if (terrain !== 'forest' && terrain !== 'brush') continue;
        burning.add(k);
        state.map.terrain[k] = 'plain';
      }
      state.terrainChanges = state.terrainChanges.filter((c) => c.original !== 'forest' && c.original !== 'brush');
      for (const u of activeUnits(state)) {
        if (!burning.has(key(u.pos))) continue;
        addStatus(ctx, u, { kind: 'dot', turns: FIRE_TURNS, amount: Math.max(2, Math.round(u.maxHp * FIRE_SHARE)), dtype: 'fire', sourceId: u.id });
      }
    }
    if (tw.kind === 'reinforcements') {
      for (const [side, id] of [['player', tw.ally], ['enemy', tw.foe]] as [Side, string | undefined][]) {
        const t = id ? content.templates[id] : undefined;
        const base = state.supply.find((x) => x.owner === side && !x.capturable) ?? state.supply.find((x) => x.owner === side);
        const spot = base ? (unitAt(state, base.pos) ? freeHexNear(state, base.pos) : base.pos) : undefined;
        if (!t || !spot) continue;
        const u = newUnit(state, t, side, spot, side === 'enemy' && !state.duel ? ENEMY_HP[state.difficulty] : 1);
        state.units.push(u);
        fx(ctx, 'summon', u.id, { targetId: u.id, hex: spot, name: t.name });
      }
    }
  }
  if (tw.kind === 'storm' && state.turn === tw.turn - 1 + (tw.turns ?? 2)) {
    cond.ranged += 1;
    ctx.events.push({ t: 'twist', kind: tw.kind, phase: 'ends' });
  }
}

export function checkOutcome(state: GameState): { outcome: GameState['outcome']; reason: string } {
  // One commander down loses the battle. In co-op there are two, and the battle goes on while either stands.
  const heroes = state.units.filter((u) => u.isHero && u.side === 'player');
  const rival = state.units.find((u) => u.isHero && u.side === 'enemy');
  if (heroes.length > 0 && heroes.every((h) => !isActive(h))) return { outcome: 'defeat', reason: 'hero' };
  // In a duel the other commander's fall ends the battle too.
  if (rival && !isActive(rival)) return { outcome: 'victory', reason: 'rival' };
  const real = (side: Side): Unit[] => activeUnits(state, side).filter((u) => !u.decoy);
  if (real('player').length === 0) return { outcome: 'defeat', reason: 'party' };
  for (const o of state.objectives) {
    if (o.optional) continue;
    if (o.kind === 'rout' && real('enemy').length === 0) return { outcome: 'victory', reason: 'rout' };
    if (o.kind === 'capture' && state.supply.some((s) => s.id === o.target && s.owner === 'player')) return { outcome: 'victory', reason: 'capture' };
    if (o.kind === 'hold' && o.target && (state.holds[o.target] ?? 0) >= (o.value ?? 1)) return { outcome: 'victory', reason: 'hold' };
    if (o.kind === 'hold-out' && state.turn > (o.value ?? state.maxTurns)) return { outcome: 'victory', reason: 'hold-out' };
  }
  if (state.turn > state.maxTurns) return { outcome: 'defeat', reason: 'time' };
  return { outcome: 'ongoing', reason: '' };
}

/**
 * Resolve one turn. Both order sets were sealed without sight of the other.
 * Units act once each in initiative order: move along their path, then use their ability.
 */
export function resolveTurn(content: Content, prev: GameState, playerOrders: Order[], enemyOrders: Order[]): { state: GameState; events: GameEvent[] } {
  if (prev.outcome !== 'ongoing') return { state: prev, events: [] };
  const state: GameState = structuredClone(prev);
  const player = sanitiseOrders(state, 'player', playerOrders);
  const enemy = sanitiseOrders(state, 'enemy', enemyOrders);
  state.log.push({ player, enemy });
  const ctx: Ctx = {
    content,
    state,
    events: [{ t: 'turn', turn: state.turn }],
    acted: new Set(),
    turnStart: new Map(state.units.map((u) => [u.id, { pos: u.pos, hp: u.hp, state: u.state }])),
    abilityDamage: 0,
    struck: new Map(),
  };
  const orders = new Map<string, Order>();
  for (const o of [...player, ...enemy]) orders.set(o.unitId, o);

  // Units given no move and no ability brace for the turn.
  for (const u of activeUnits(state)) {
    const o = orders.get(u.id);
    if (!o || (o.path.length === 0 && !o.abilityId)) u.statuses.push({ kind: 'braced', turns: 1 });
  }

  // Damage over time ticks at the start of the turn.
  for (const u of activeUnits(state)) {
    for (const s of u.statuses.filter((x) => x.kind === 'dot')) {
      if (!isActive(u)) break;
      const amount = s.amount ?? 0;
      s.turns -= 1;
      ctx.events.push({ t: 'dot', unitId: u.id, amount, dtype: s.dtype ?? 'physical' });
      const source = s.sourceId ? getUnit(state, s.sourceId) : undefined;
      dealDamage(ctx, source && isActive(source) ? source : undefined, u, amount, s.dtype ?? 'physical', false, true);
    }
    u.statuses = u.statuses.filter((s) => s.kind !== 'dot' || s.turns > 0);
  }

  const rng = new Rng(hashSeed(state.seed, state.turn));
  const tiebreak = new Map(state.units.map((u) => [u.id, rng.next()]));
  const sequence = activeUnits(state)
    .slice()
    .sort((a, b) => initiative(content, b, state.turn) - initiative(content, a, state.turn) || (tiebreak.get(b.id) ?? 0) - (tiebreak.get(a.id) ?? 0));

  for (const u of sequence) {
    if (!isActive(u)) continue;
    if (hasStatus(u, 'stun')) {
      ctx.events.push({ t: 'stunned', unitId: u.id });
      ctx.acted.add(u.id);
      continue;
    }
    const o = orders.get(u.id);
    if (o) {
      resolveMove(ctx, u, o.path);
      resolveAbility(ctx, u, o);
    }
    ctx.acted.add(u.id);
  }

  endOfTurn(ctx, orders);
  state.turn += 1;
  const result = checkOutcome(state);
  if (result.outcome !== 'ongoing') {
    state.outcome = result.outcome;
    ctx.events.push({ t: 'outcome', outcome: result.outcome, reason: result.reason });
  }
  return { state, events: ctx.events };
}

/** Rebuild a battle from its seed and sealed order log. Used for saves, score checks and play by post. */
export function replay(mission: MissionData, content: Content, difficulty: Difficulty, seed: number, log: GameState['log'], opts: GameOptions = {}): GameState {
  let state = createGame(mission, content, difficulty, seed, opts);
  for (const turn of log) {
    if (state.outcome !== 'ongoing') break;
    state = resolveTurn(content, state, turn.player, turn.enemy).state;
  }
  return state;
}
