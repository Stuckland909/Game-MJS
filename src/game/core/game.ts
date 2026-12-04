import {
  activeUnits,
  getUnit,
  hasStatus,
  inSupply,
  isActive,
  moveAllowance,
  passable,
  surrounded,
  terrainAt,
  unitAt,
  inEnemyZone,
} from './board';
import { distance, eq, key, offsetToAxial, stepAway, type Hex } from './hex';
import { hashSeed, Rng } from './rng';
import type { MissionData } from './schemas';
import {
  TERRAIN,
  TERRAIN_CODES,
  type AbilityDef,
  type DamageType,
  type Difficulty,
  type Effect,
  type GameEvent,
  type GameState,
  type Order,
  type Side,
  type Status,
  type Terrain,
  type Unit,
  type UnitTemplate,
} from './types';

export const RULES_VERSION = 1;
export const MAX_MORALE = 10;

export interface Content {
  templates: Record<string, UnitTemplate>;
}

const DIFF_RANK: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 2 };
const ENEMY_HP: Record<Difficulty, number> = { easy: 0.8, normal: 1.25, hard: 1.35 };

export function template(content: Content, u: Unit): UnitTemplate {
  const t = content.templates[u.templateId];
  if (!t) throw new Error(`Unknown unit template ${u.templateId}`);
  return t;
}

export function ability(content: Content, u: Unit, abilityId: string | undefined): AbilityDef | undefined {
  if (!abilityId) return undefined;
  return template(content, u).abilities.find((a) => a.id === abilityId);
}

export function createGame(mission: MissionData, content: Content, difficulty: Difficulty, seed: number, opts: { heroName?: string } = {}): GameState {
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

  const units: Unit[] = [];
  const makeUnit = (templateId: string, side: Side, at: [number, number], idx: number, name?: string, hero = false): Unit => {
    const t = content.templates[templateId];
    if (!t) throw new Error(`Mission ${mission.id} uses unknown template ${templateId}`);
    const hp = side === 'enemy' ? Math.round(t.maxHp * ENEMY_HP[difficulty]) : t.maxHp;
    return {
      id: `${side === 'player' ? 'p' : 'e'}${idx}`,
      templateId,
      name: name ?? t.name,
      side,
      isHero: hero,
      pos: offsetToAxial(at[0], at[1]),
      hp,
      maxHp: hp,
      morale: MAX_MORALE,
      statuses: [],
      cooldowns: {},
      threat: 0,
      state: 'active',
    };
  };
  mission.party.forEach((p, i) => units.push(makeUnit(p.templateId, 'player', p.at, i, p.hero && opts.heroName ? opts.heroName : p.name, p.hero ?? false)));
  mission.enemies
    .filter((e) => DIFF_RANK[e.minDifficulty ?? 'easy'] <= DIFF_RANK[difficulty])
    .forEach((e, i) => units.push(makeUnit(e.templateId, 'enemy', e.at, i, e.name)));

  // Number duplicate names so reports can tell units apart: Brigand 1, Brigand 2.
  const counts = new Map<string, number>();
  for (const u of units) counts.set(`${u.side}:${u.name}`, (counts.get(`${u.side}:${u.name}`) ?? 0) + 1);
  const used = new Map<string, number>();
  for (const u of units) {
    const k = `${u.side}:${u.name}`;
    if ((counts.get(k) ?? 0) > 1) {
      const n = (used.get(k) ?? 0) + 1;
      used.set(k, n);
      u.name = `${u.name} ${n}`;
    }
  }

  const seen = new Set<string>();
  for (const u of units) {
    const k = key(u.pos);
    if (seen.has(k)) throw new Error(`Mission ${mission.id}: two units start on ${k}`);
    if (!terrain[k] || !TERRAIN[terrain[k]].passable) throw new Error(`Mission ${mission.id}: unit ${u.id} starts on impassable ${k}`);
    seen.add(k);
  }

  return {
    rulesVersion: RULES_VERSION,
    missionId: mission.id,
    seed,
    difficulty,
    turn: 1,
    maxTurns: mission.maxTurns,
    map: { cols, rows, terrain },
    units,
    supply: mission.supply.map((s) => ({ id: s.id, owner: s.side, pos: offsetToAxial(s.at[0], s.at[1]), capturable: s.capturable })),
    objectives: mission.objectives.map((o) => ({ ...o })),
    outcome: 'ongoing',
    log: [],
    stats: {
      attacksOrdered: 0,
      attacksLanded: 0,
      attacksWasted: 0,
      playerLosses: 0,
      enemyFallen: 0,
      enemySurrendered: 0,
      damageTaken: 0,
    },
  };
}

export function initiative(content: Content, u: Unit): number {
  let i = template(content, u).initiative;
  if (hasStatus(u, 'haste')) i += 3;
  if (hasStatus(u, 'slow')) i -= 3;
  return i;
}

export function defenceOf(content: Content, state: GameState, u: Unit): number {
  const t = terrainAt(state, u.pos);
  let d = template(content, u).defence + (t ? TERRAIN[t].defence : 0);
  if (hasStatus(u, 'braced')) d += 0.2;
  return Math.min(0.6, d);
}

export function isFlanked(state: GameState, attacker: Unit, target: Unit): boolean {
  return state.units.some(
    (o) => isActive(o) && o.id !== attacker.id && o.side === attacker.side && distance(o.pos, target.pos) === 1,
  );
}

/** Damage one hit would deal right now, before shields. Deterministic, so predictions are exact. */
export function hitDamage(content: Content, state: GameState, attacker: Unit, target: Unit, amount: number): { amount: number; flanked: boolean } {
  const flanked = isFlanked(state, attacker, target);
  const raw = amount * (flanked ? 1.25 : 1) * (1 - defenceOf(content, state, target));
  return { amount: Math.max(1, Math.round(raw)), flanked };
}

/** Normalise and sanity-check an order set for one side. Unknown, duplicate or foreign orders are dropped. */
export function sanitiseOrders(state: GameState, side: Side, orders: Order[]): Order[] {
  const seen = new Set<string>();
  const out: Order[] = [];
  for (const o of orders) {
    const u = getUnit(state, o.unitId);
    if (!u || u.side !== side || !isActive(u) || seen.has(u.id)) continue;
    seen.add(u.id);
    out.push({ unitId: o.unitId, path: o.path.slice(0, 12), abilityId: o.abilityId, targetId: o.targetId });
  }
  return out;
}

interface Ctx {
  content: Content;
  state: GameState;
  events: GameEvent[];
  acted: Set<string>;
}

const LINGERING: Status['kind'][] = ['stun', 'root', 'slow', 'haste', 'taunt'];

function addStatus(ctx: Ctx, target: Unit, status: Status): void {
  const s = { ...status };
  // A status landing on a unit that already acted this turn must still bite next turn.
  if (LINGERING.includes(s.kind) && ctx.acted.has(target.id)) s.turns += 1;
  const existing = target.statuses.find((x) => x.kind === s.kind && x.kind !== 'dot');
  if (existing) {
    existing.turns = Math.max(existing.turns, s.turns);
    if (s.amount !== undefined) existing.amount = Math.max(existing.amount ?? 0, s.amount);
    if (s.sourceId) existing.sourceId = s.sourceId;
  } else {
    target.statuses.push(s);
  }
  ctx.events.push({ t: 'status', targetId: target.id, kind: s.kind, turns: status.turns });
}

function fall(ctx: Ctx, u: Unit, byId?: string): void {
  u.state = 'fallen';
  u.hp = 0;
  ctx.events.push({ t: 'fall', unitId: u.id, byId });
  if (u.side === 'player') ctx.state.stats.playerLosses++;
  else ctx.state.stats.enemyFallen++;
  for (const ally of activeUnits(ctx.state, u.side)) {
    if (distance(ally.pos, u.pos) <= 2) ally.morale = Math.max(0, ally.morale - 1);
  }
}

function dealDamage(ctx: Ctx, source: Unit | undefined, target: Unit, amount: number, dtype: DamageType, flanked: boolean): void {
  let remaining = amount;
  let absorbed = 0;
  const shield = target.statuses.find((s) => s.kind === 'shield' && s.turns > 0);
  if (shield && (shield.amount ?? 0) > 0) {
    absorbed = Math.min(shield.amount ?? 0, remaining);
    shield.amount = (shield.amount ?? 0) - absorbed;
    remaining -= absorbed;
    if ((shield.amount ?? 0) <= 0) target.statuses = target.statuses.filter((s) => s !== shield);
  }
  target.hp = Math.max(0, target.hp - remaining);
  if (target.side === 'player') ctx.state.stats.damageTaken += remaining;
  if (source) source.threat += remaining + absorbed;
  ctx.events.push({ t: 'damage', sourceId: source?.id ?? '', targetId: target.id, amount: remaining, absorbed, dtype, flanked });
  if (target.hp <= 0) fall(ctx, target, source?.id);
}

function applyEffect(ctx: Ctx, caster: Unit, target: Unit, effect: Effect): void {
  if (!isActive(target)) return;
  const { content, state } = ctx;
  switch (effect.kind) {
    case 'damage': {
      const hit = hitDamage(content, state, caster, target, effect.amount);
      dealDamage(ctx, caster, target, hit.amount, effect.dtype, hit.flanked);
      return;
    }
    case 'heal': {
      const amount = Math.min(effect.amount, target.maxHp - target.hp);
      target.hp += amount;
      caster.threat += Math.ceil(amount / 2);
      ctx.events.push({ t: 'heal', sourceId: caster.id, targetId: target.id, amount });
      return;
    }
    case 'dot':
      addStatus(ctx, target, { kind: 'dot', turns: effect.turns, amount: effect.amount, dtype: effect.dtype, sourceId: caster.id });
      return;
    case 'shield':
      addStatus(ctx, target, { kind: 'shield', turns: effect.turns, amount: effect.amount });
      return;
    case 'stun':
    case 'root':
    case 'slow':
    case 'haste':
      addStatus(ctx, target, { kind: effect.kind, turns: effect.turns, sourceId: caster.id });
      return;
    case 'taunt': {
      caster.threat += 30;
      const victims = target.id === caster.id ? activeUnits(state).filter((e) => e.side !== caster.side && distance(e.pos, caster.pos) <= 3) : [target];
      for (const v of victims) addStatus(ctx, v, { kind: 'taunt', turns: effect.turns, sourceId: caster.id });
      return;
    }
    case 'cleanse': {
      const dots = target.statuses.filter((s) => s.kind === 'dot');
      const removeSet = new Set(dots.slice(0, effect.amount));
      target.statuses = target.statuses.filter((s) => !removeSet.has(s));
      ctx.events.push({ t: 'cleanse', targetId: target.id, removed: removeSet.size });
      return;
    }
    case 'knockback': {
      for (let i = 0; i < effect.hexes; i++) {
        const dest = stepAway(caster.pos, target.pos);
        if (!passable(state, dest) || unitAt(state, dest)) break;
        target.pos = dest;
        ctx.events.push({ t: 'knockback', targetId: target.id, to: dest });
      }
      return;
    }
  }
}

function resolveMove(ctx: Ctx, u: Unit, path: Hex[]): void {
  const { state, content } = ctx;
  let budget = moveAllowance(u, template(content, u).move);
  const from = u.pos;
  let cur = u.pos;
  for (const step of path) {
    if (distance(cur, step) !== 1) break;
    const t = terrainAt(state, step);
    if (!t || !TERRAIN[t].passable || TERRAIN[t].cost > budget) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: cur, reason: 'terrain' });
      break;
    }
    const occ = unitAt(state, step);
    if (occ) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: cur, byId: occ.id, reason: 'occupied' });
      break;
    }
    budget -= TERRAIN[t].cost;
    cur = step;
    u.pos = cur;
    if (inEnemyZone(state, cur, u.side) && step !== path[path.length - 1]) {
      ctx.events.push({ t: 'blocked', unitId: u.id, at: cur, reason: 'zone' });
      break;
    }
  }
  if (!eq(from, u.pos)) ctx.events.push({ t: 'move', unitId: u.id, from, to: u.pos });
}

function resolveAbility(ctx: Ctx, u: Unit, order: Order): void {
  const { state, content } = ctx;
  const ab = ability(content, u, order.abilityId);
  if (!ab) return;
  if ((u.cooldowns[ab.id] ?? 0) > 0) return;
  let target = ab.target === 'self' ? u : order.targetId ? getUnit(state, order.targetId) : undefined;
  if (u.side === 'player' && ab.target === 'enemy') state.stats.attacksOrdered++;

  if (ab.target === 'enemy') {
    const taunt = u.statuses.find((s) => s.kind === 'taunt' && s.turns > 0 && s.sourceId);
    const taunter = taunt?.sourceId ? getUnit(state, taunt.sourceId) : undefined;
    if (taunter && isActive(taunter) && taunter.id !== target?.id && distance(u.pos, taunter.pos) <= ab.range) {
      ctx.events.push({ t: 'taunted', unitId: u.id, byId: taunter.id });
      target = taunter;
    }
  }

  if (!target || !isActive(target)) {
    ctx.events.push({ t: 'target-gone', unitId: u.id, abilityId: ab.id, targetId: order.targetId ?? '' });
    if (u.side === 'player' && ab.target === 'enemy') state.stats.attacksWasted++;
    return;
  }
  const wantSide = ab.target === 'enemy' ? (u.side === 'player' ? 'enemy' : 'player') : u.side;
  if (target.side !== wantSide) return;
  if (distance(u.pos, target.pos) > ab.range) {
    ctx.events.push({ t: 'out-of-range', unitId: u.id, abilityId: ab.id, targetId: target.id });
    if (u.side === 'player' && ab.target === 'enemy') state.stats.attacksWasted++;
    return;
  }
  ctx.events.push({ t: 'ability', unitId: u.id, abilityId: ab.id, targetId: target.id });
  if (u.side === 'player' && ab.target === 'enemy') state.stats.attacksLanded++;
  for (const effect of ab.effects) applyEffect(ctx, u, target, effect);
  if (ab.cooldown > 0) u.cooldowns[ab.id] = ab.cooldown + 1;
}

function endOfTurn(ctx: Ctx): void {
  const { state } = ctx;
  for (const s of state.supply) {
    if (!s.capturable) continue;
    const occ = unitAt(state, s.pos);
    if (occ && occ.side !== s.owner) {
      s.owner = occ.side;
      ctx.events.push({ t: 'capture', supplyId: s.id, side: occ.side });
    }
  }
  for (const u of activeUnits(state)) {
    const supplied = inSupply(state, u);
    const ringed = surrounded(state, u);
    if (!supplied) {
      u.morale -= 2;
      ctx.events.push({ t: 'supply', unitId: u.id, inSupply: false });
    }
    if (ringed) {
      u.morale -= 2;
      ctx.events.push({ t: 'surrounded', unitId: u.id });
    }
    if (supplied && !ringed) u.morale = Math.min(MAX_MORALE, u.morale + 1);
    if (u.isHero) u.morale = Math.max(1, u.morale);
    if (!supplied || ringed) ctx.events.push({ t: 'morale', unitId: u.id, morale: Math.max(0, u.morale) });
  }
  for (const u of activeUnits(state)) {
    if (u.morale <= 0 && !u.isHero) {
      u.state = 'surrendered';
      u.morale = 0;
      ctx.events.push({ t: 'surrender', unitId: u.id });
      if (u.side === 'enemy') state.stats.enemySurrendered++;
      else state.stats.playerLosses++;
    }
  }
  for (const u of state.units) {
    for (const ab of Object.keys(u.cooldowns)) {
      const left = (u.cooldowns[ab] ?? 0) - 1;
      if (left <= 0) delete u.cooldowns[ab];
      else u.cooldowns[ab] = left;
    }
    u.statuses = u.statuses
      .map((s) => (s.kind === 'dot' ? s : { ...s, turns: s.turns - 1 }))
      .filter((s) => s.turns > 0 && s.kind !== 'braced');
    u.threat = Math.floor(u.threat * 0.8);
  }
}

export function checkOutcome(state: GameState): { outcome: GameState['outcome']; reason: string } {
  const hero = state.units.find((u) => u.isHero);
  if (hero && !isActive(hero)) return { outcome: 'defeat', reason: 'hero' };
  if (activeUnits(state, 'player').length === 0) return { outcome: 'defeat', reason: 'party' };
  for (const o of state.objectives) {
    if (o.optional) continue;
    if (o.kind === 'rout' && activeUnits(state, 'enemy').length === 0) return { outcome: 'victory', reason: 'rout' };
    if (o.kind === 'capture' && state.supply.some((s) => s.id === o.target && s.owner === 'player')) return { outcome: 'victory', reason: 'capture' };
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
  const ctx: Ctx = { content, state, events: [{ t: 'turn', turn: state.turn }], acted: new Set() };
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
      dealDamage(ctx, source && isActive(source) ? source : undefined, u, amount, s.dtype ?? 'physical', false);
    }
    u.statuses = u.statuses.filter((s) => s.kind !== 'dot' || s.turns > 0);
  }

  const rng = new Rng(hashSeed(state.seed, state.turn));
  const tiebreak = new Map(state.units.map((u) => [u.id, rng.next()]));
  const sequence = activeUnits(state)
    .slice()
    .sort((a, b) => initiative(content, b) - initiative(content, a) || (tiebreak.get(b.id) ?? 0) - (tiebreak.get(a.id) ?? 0));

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

  endOfTurn(ctx);
  state.turn += 1;
  const result = checkOutcome(state);
  if (result.outcome !== 'ongoing') {
    state.outcome = result.outcome;
    ctx.events.push({ t: 'outcome', outcome: result.outcome, reason: result.reason });
  }
  return { state, events: ctx.events };
}

/** Rebuild a battle from its seed and sealed order log. Used for saves, score checks and play by post. */
export function replay(mission: MissionData, content: Content, difficulty: Difficulty, seed: number, log: GameState['log'], opts: { heroName?: string } = {}): GameState {
  let state = createGame(mission, content, difficulty, seed, opts);
  for (const turn of log) {
    if (state.outcome !== 'ongoing') break;
    state = resolveTurn(content, state, turn.player, turn.enemy).state;
  }
  return state;
}

