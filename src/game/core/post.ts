import LZString from 'lz-string';
import { z } from 'zod';
import { planOrders } from './ai';
import { applyCallings, callingsSchema, castCommander, castSeatProblem, castSeatSchema, mergeCallings, validCalling, type Callings } from './calling';
import { buildBattle, levelOf, sheetSchema, validateSheet, validParty, type GameData, type Sheet } from './character';
import { dispatchFor } from './dispatch';
import { buildCoop, buildDuel, COOP_PARTY_SIZE, DUEL_PARTY_SIZE, type Duellist } from './duel';
import { FORM_PREFIX, HERO_TEMPLATE_ID } from './character';
import { RULES_VERSION, createGame, resolveTurn, type Content } from './game';
import type { ScoreEntry } from './hall';
import type { MissionData } from './schemas';
import { scoreBattle } from './score';
import type { Difficulty, GameEvent, GameState, Order, Unit } from './types';
import { gambitWon, shapeBattle, type Gambit } from './wager';

/**
 * Play by post. No server: a link or a text code carries what the other device needs.
 * Every payload is untrusted. It must pass a schema, and the game replays it before it believes it.
 */
export const POST_PREFIX = 'MGP1.';
export const LINK_KEY = 'p';
const MAX_POST_LENGTH = 60_000;

/** One order in short form, to keep codes small. */
const packedOrder = z.object({
  u: z.string().max(24),
  p: z.array(z.number().int().min(-60).max(60)).max(24),
  a: z.string().max(40).optional(),
  t: z.string().max(24).optional(),
  h: z.tuple([z.number().int().min(-60).max(60), z.number().int().min(-60).max(60)]).optional(),
});
export type PackedOrder = z.infer<typeof packedOrder>;
export const packedTurn = z.array(packedOrder).max(16);
/** A turn of a battle fought alone. A party of ten and what it summons give more orders than a posted game ever holds. */
const soloTurn = z.array(packedOrder).max(24);

export function packOrders(orders: readonly Order[]): PackedOrder[] {
  return orders.map((o) => ({
    u: o.unitId,
    p: o.path.flatMap((h) => [h.q, h.r]),
    ...(o.abilityId ? { a: o.abilityId } : {}),
    ...(o.targetId ? { t: o.targetId } : {}),
    ...(o.targetHex ? { h: [o.targetHex.q, o.targetHex.r] as [number, number] } : {}),
  }));
}

export function unpackOrders(packed: readonly PackedOrder[]): Order[] {
  return packed.map((o) => {
    const path: Order['path'] = [];
    for (let i = 0; i + 1 < o.p.length; i += 2) path.push({ q: o.p[i]!, r: o.p[i + 1]! });
    return { unitId: o.u, path, ...(o.a ? { abilityId: o.a } : {}), ...(o.t ? { targetId: o.t } : {}), ...(o.h ? { targetHex: { q: o.h[0], r: o.h[1] } } : {}) };
  });
}

/** A won battle in short form: enough for another device to fight it again and check the score. */
const scoreCodeSchema = z.object({
  k: z.literal('s'),
  r: z.number().int(),
  m: z.string().max(40),
  d: z.enum(['easy', 'normal', 'hard']),
  s: z.number().int().nonnegative(),
  n: z.number().int().min(0).max(4000),
  sh: sheetSchema,
  p: z.array(z.string().max(40)).max(9),
  /** The callings the commander's companions fought under. */
  y: callingsSchema.optional(),
  c: z.string().max(40).optional(),
  g: z.string().max(40).optional(),
  sim: z.boolean().optional(),
  w: z.string().regex(/^\d{4}-W\d{2}$/).optional(),
  dt: z.string().max(40),
  /** The commander's sealed orders, turn by turn. A simulated battle carries none: the bot's orders can be worked out again. */
  l: z.array(soloTurn).max(60).optional(),
});
type ScoreCode = z.infer<typeof scoreCodeSchema>;

export function pack(payload: unknown): string {
  return POST_PREFIX + LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export type Unpacked = { ok: true; payload: unknown } | { ok: false; error: string };

/** Accepts a bare code or a whole link that carries one. */
export function unpack(text: string): Unpacked {
  let code = text.replace(/\s+/g, '');
  const at = code.indexOf(POST_PREFIX);
  if (at < 0) return { ok: false, error: 'That does not look like a play by post code. A code starts with MGP1.' };
  code = code.slice(at);
  if (code.length > MAX_POST_LENGTH) return { ok: false, error: 'That code is too long.' };
  try {
    const json = LZString.decompressFromEncodedURIComponent(code.slice(POST_PREFIX.length));
    if (!json || json.length > 400_000) return { ok: false, error: 'The code is damaged. Copy it again in full.' };
    return { ok: true, payload: JSON.parse(json) as unknown };
  } catch {
    return { ok: false, error: 'The code is damaged. Copy it again in full.' };
  }
}

/** What kind of code this is, read from the payload without trusting the rest of it. */
export function kindOf(payload: unknown): 'score' | 'duel' | 'coop' | 'warband' | undefined {
  const k = typeof payload === 'object' && payload !== null ? (payload as { k?: unknown }).k : undefined;
  return k === 's' ? 'score' : k === 'd' ? 'duel' : k === 'c' ? 'coop' : k === 'w' ? 'warband' : undefined;
}

export interface PostDeps {
  base: Content;
  data: GameData;
  missions: readonly MissionData[];
  gambits: readonly Gambit[];
  /** Finds missions outside the campaign list, such as a skirmish rebuilt from its id. */
  find?: (id: string) => MissionData | undefined;
}

/** A score code for a recorded win. */
export function encodeScore(entry: ScoreEntry): string | undefined {
  const sheet = sheetSchema.safeParse(entry.sheet);
  if (!sheet.success) return undefined;
  const turns = z.array(z.object({ player: z.array(z.unknown()) })).safeParse(entry.log);
  if (!turns.success) return undefined;
  const code: ScoreCode = {
    k: 's',
    r: entry.rulesVersion,
    m: entry.missionId,
    d: entry.difficulty,
    s: entry.seed,
    n: entry.total,
    sh: sheet.data,
    p: entry.party ?? [],
    ...(entry.callings ? { y: entry.callings } : {}),
    ...(entry.choice ? { c: entry.choice } : {}),
    ...(entry.gambit ? { g: entry.gambit } : {}),
    ...(entry.simulated ? { sim: true } : {}),
    ...(entry.week ? { w: entry.week } : {}),
    dt: entry.date,
    ...(entry.simulated ? {} : { l: turns.data.map((t) => packOrders(t.player as Order[])) }),
  };
  return pack(code);
}

/** Fight a recorded battle again from the commander's orders. The enemy's orders are worked out afresh, never taken on trust. */
export function refight(deps: PostDeps, mission: MissionData, sheet: Sheet, c: Pick<ScoreCode, 'd' | 's' | 'p' | 'y' | 'c' | 'g' | 'sim' | 'w' | 'l'>): GameState {
  const built = buildBattle(applyCallings(deps.base, deps.data, c.y), deps.data, mission, sheet, c.p, c.w ? levelOf(sheet) : undefined);
  const gambit = deps.gambits.find((g) => g.id === c.g);
  const opts = shapeBattle(mission, built.opts, c.c, gambit);
  let state = createGame(mission, built.content, c.d, c.s, opts);
  const turns = c.l ?? [];
  for (let i = 0; state.outcome === 'ongoing' && i < 60; i++) {
    const mine = c.sim ? planOrders(built.content, state, 'player', 'normal', 1) : turns[i] ? unpackOrders(turns[i]!) : undefined;
    if (!mine) break;
    state = resolveTurn(built.content, state, mine, planOrders(built.content, state, 'enemy', state.difficulty)).state;
  }
  return state;
}

export type ScoreCheck = { ok: true; entry: ScoreEntry } | { ok: false; error: string };

/** Check a score code by fighting its battle again. Only a win with the same score passes. */
export function confirmScore(deps: PostDeps, payload: unknown): ScoreCheck {
  const parsed = scoreCodeSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: 'The code does not hold a valid score.' };
  const c = parsed.data;
  if (c.r !== RULES_VERSION) return { ok: false, error: 'That score was won under a different edition of the rules. It cannot be checked here.' };
  const problems = validateSheet(deps.data, c.sh);
  if (problems.length) return { ok: false, error: `The commander in that code breaks the rules: ${problems[0]}` };
  let mission = deps.missions.find((m) => m.id === c.m) ?? deps.find?.(c.m);
  if (c.w) {
    const d = dispatchFor(deps.missions, c.w);
    if (!d || d.mission.id !== c.m || d.seed !== c.s || d.difficulty !== c.d) return { ok: false, error: 'That code does not match the Weekly Dispatch it names.' };
    mission = d.mission;
  }
  if (!mission) return { ok: false, error: 'That score is for a battle this game does not know.' };
  if (!validParty(deps.base, mission, c.p)) return { ok: false, error: 'The party in that code does not fit the mission.' };
  if (!callingsOk(deps, c.y)) return { ok: false, error: 'A companion in that code has a calling this game does not know.' };
  if (c.c && !mission.choice?.options.some((o) => o.id === c.c)) return { ok: false, error: 'The code does not hold a valid score.' };
  if (c.g && !deps.gambits.some((g) => g.id === c.g)) return { ok: false, error: 'The code does not hold a valid score.' };
  let state: GameState;
  try {
    state = refight(deps, mission, c.sh, c);
  } catch {
    return { ok: false, error: 'The battle in that code could not be fought again.' };
  }
  if (state.outcome !== 'victory') return { ok: false, error: 'The orders in that code do not win the battle. The score is not confirmed.' };
  const gambit = deps.gambits.find((g) => g.id === c.g);
  const total = scoreBattle(mission, state, c.sim === true, gambit && gambitWon(gambit, mission, state) ? gambit.bonus : 0).total;
  if (total !== c.n) return { ok: false, error: `The code claims ${c.n} and the replay scores ${total}. The score is not confirmed.` };
  return {
    ok: true,
    entry: {
      missionId: mission.id,
      difficulty: c.d,
      total,
      seed: c.s,
      rulesVersion: c.r,
      log: state.log,
      name: c.sh.name,
      race: c.sh.raceId,
      className: c.sh.classId,
      specialisation: c.sh.specId ?? null,
      level: levelOf(c.sh),
      sheet: c.sh,
      party: c.p,
      ...(c.y ? { callings: c.y } : {}),
      ...(c.c ? { choice: c.c } : {}),
      ...(c.g ? { gambit: c.g } : {}),
      ...(c.sim ? { simulated: true } : {}),
      ...(c.w ? { week: c.w } : {}),
      shared: true,
      date: c.dt,
    },
  };
}

/* ---------- duel and co-op by post ---------- */

/** A seat. `c` marks one of the family in it as the commander, built from the calling it carries. */
const seatSchema = z.object({ n: z.string().min(1).max(20), sh: sheetSchema, p: z.array(z.string().max(40)).max(DUEL_PARTY_SIZE), y: callingsSchema.optional(), c: castSeatSchema.optional() });

/**
 * A game in the post. It carries both parties, the seed and every sealed turn so far,
 * so the other device rebuilds the field by replaying it. `q` holds the sender's orders
 * for the turn in hand, which the receiver's game keeps out of sight until they seal their own.
 */
const postGameSchema = z.object({
  k: z.enum(['d', 'c']),
  r: z.number().int(),
  s: z.number().int().nonnegative(),
  /** Co-op only: the mission and its difficulty. */
  m: z.string().max(40).optional(),
  d: z.enum(['easy', 'normal', 'hard']).optional(),
  pl: z.array(seatSchema).min(1).max(2),
  l: z.array(z.tuple([packedTurn, packedTurn])).max(60),
  q: packedTurn.optional(),
  /** The seat that sent this: 0 for the challenger, 1 for the one who answered. */
  f: z.union([z.literal(0), z.literal(1)]),
});
export type PostGame = z.infer<typeof postGameSchema>;

export const toSeat = (d: Duellist): PostGame['pl'][number] => ({ n: d.name, sh: d.sheet, p: d.party, ...(d.callings ? { y: d.callings } : {}), ...(d.cast ? { c: d.cast } : {}) });
/** The player a seat describes. With the game's rules in hand, one of the family comes with the commander their calling makes. */
export const fromSeat = (p: PostGame['pl'][number], deps?: Pick<PostDeps, 'data' | 'base'>): Duellist => ({
  name: p.n,
  sheet: p.sh,
  party: p.p,
  ...(p.y ? { callings: p.y } : {}),
  ...(p.c ? { cast: p.c, ...(deps ? { hero: castCommander(deps.data, deps.base, p.c.id, p.sh) } : {}) } : {}),
});

/** Every calling in a code must name a real race and an available class. */
export function callingsOk(deps: Pick<PostDeps, 'data'>, k: Callings | undefined): boolean {
  return !k || Object.values(k).every((c) => validCalling(deps.data, c));
}

export type PostCheck = { ok: true; game: PostGame } | { ok: false; error: string };

/** Check a duel or co-op code: the schema, the edition, both commanders and every companion. */
export function readPostGame(deps: PostDeps, payload: unknown): PostCheck {
  const parsed = postGameSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: 'The code does not hold a valid game.' };
  const g = parsed.data;
  if (g.r !== RULES_VERSION) return { ok: false, error: 'That game was begun under a different edition of the rules. Both players need the same version of the game.' };
  const size = g.k === 'd' ? DUEL_PARTY_SIZE : COOP_PARTY_SIZE;
  for (const seat of g.pl) {
    const problems = validateSheet(deps.data, seat.sh);
    if (problems.length) return { ok: false, error: `A commander in that code breaks the rules: ${problems[0]}` };
    const known = seat.p.every((id) => !!deps.base.templates[id] && id !== HERO_TEMPLATE_ID && !id.startsWith(FORM_PREFIX));
    if (seat.p.length !== size || new Set(seat.p).size !== size || !known) return { ok: false, error: 'A party in that code does not fit the game.' };
    if (!callingsOk(deps, seat.y)) return { ok: false, error: 'A companion in that code has a calling this game does not know.' };
    // One of the family as the commander: a duel takes them at the level the sheet shows, co-op at the mission's.
    const level = g.k === 'c' ? (deps.missions.find((m) => m.id === g.m)?.level ?? 1) : levelOf(seat.sh);
    const wrong = seat.c ? castSeatProblem(deps.data, deps.base, seat.n, seat.sh, seat.c, level) : undefined;
    if (wrong) return { ok: false, error: wrong };
  }
  // One of each on a side. In a duel the two parties are two sides, so only a seat's own party counts. In co-op both seats share one.
  const [one, two] = g.pl;
  if (g.k === 'c' && one?.c && two?.c && one.c.id === two.c.id) return { ok: false, error: `${one.n} is in that game twice. One of the two players needs to pick someone else.` };
  for (const seat of g.pl) {
    if (!seat.c) continue;
    const parties = g.k === 'c' ? g.pl.flatMap((x) => x.p) : seat.p;
    if (parties.includes(seat.c.id)) return { ok: false, error: `${seat.n} is in that game twice: once as a commander and once as a companion.` };
  }
  if (g.k === 'c' && (!g.d || !deps.missions.some((m) => m.id === g.m))) return { ok: false, error: 'That game is for a mission this game does not know.' };
  if (g.pl.length < 2 && (g.l.length > 0 || g.q)) return { ok: false, error: 'The code does not hold a valid game.' };
  return { ok: true, game: g };
}

export interface PostBattle {
  kind: 'duel' | 'coop';
  mission: MissionData;
  difficulty: Difficulty;
  content: Content;
  opts: ReturnType<typeof buildDuel>['opts'];
}

/** The field a posted game is fought on. It needs both parties. */
export function postBattle(deps: PostDeps, duelMission: MissionData, g: PostGame): PostBattle | undefined {
  const [a, b] = g.pl;
  if (!a || !b) return undefined;
  // Both devices build the same units: the callings travel in the code, and the challenger's word stands where two differ.
  const base = applyCallings(deps.base, deps.data, mergeCallings([a.y, b.y]));
  if (g.k === 'd') return { kind: 'duel', mission: duelMission, difficulty: 'easy', ...buildDuel(base, deps.data, duelMission, fromSeat(a, deps), fromSeat(b, deps)) };
  const mission = deps.missions.find((m) => m.id === g.m);
  if (!mission || !g.d) return undefined;
  return { kind: 'coop', mission, difficulty: g.d, ...buildCoop(base, deps.data, mission, fromSeat(a, deps), fromSeat(b, deps)) };
}

/** In co-op, which player commands a unit: the first two of the party are the first player's, the next two the second's. A summoned unit follows its summoner. */
export function coopSeat(state: GameState, unit: Unit): 0 | 1 {
  let u: Unit | undefined = unit;
  for (let i = 0; u?.summonerId && i < 8; i++) u = state.units.find((x) => x.id === u!.summonerId);
  const party = state.units.filter((x) => x.side === 'player' && !x.summonerId);
  const at = u ? party.findIndex((x) => x.id === u!.id) : -1;
  return at >= 2 && at < 4 ? 1 : 0;
}

/** Resolve one turn of a posted game from each seat's sealed orders. */
export function stepPost(b: PostBattle, state: GameState, first: readonly Order[], second: readonly Order[]): { state: GameState; events: GameEvent[] } {
  if (b.kind === 'duel') return resolveTurn(b.content, state, [...first], [...second]);
  // Co-op: each player's orders count only for the units that player commands. The computer leads the enemy.
  const own = (orders: readonly Order[], seat: 0 | 1): Order[] =>
    orders.filter((o) => {
      const u = state.units.find((x) => x.id === o.unitId);
      return !!u && u.side === 'player' && coopSeat(state, u) === seat;
    });
  return resolveTurn(b.content, state, [...own(first, 0), ...own(second, 1)], planOrders(b.content, state, 'enemy', state.difficulty));
}

/** Rebuild a posted game by replaying its sealed turns. Also gives the state before the last turn and that turn's events, for the report. */
export function replayPost(b: PostBattle, g: PostGame): { state: GameState; before?: GameState; events?: GameEvent[] } {
  let state = createGame(b.mission, b.content, b.difficulty, g.s, b.opts);
  let before: GameState | undefined;
  let events: GameEvent[] | undefined;
  for (const [a, c] of g.l) {
    if (state.outcome !== 'ongoing') break;
    before = state;
    const r = stepPost(b, state, unpackOrders(a), unpackOrders(c));
    state = r.state;
    events = r.events;
  }
  return { state, ...(before && events ? { before, events } : {}) };
}
