import LZString from 'lz-string';
import { z } from 'zod';
import { planOrders } from './ai';
import { buildBattle, levelOf, sheetSchema, validateSheet, validParty, type GameData, type Sheet } from './character';
import { dispatchFor } from './dispatch';
import { RULES_VERSION, createGame, resolveTurn, type Content } from './game';
import type { ScoreEntry } from './hall';
import type { MissionData } from './schemas';
import { scoreBattle } from './score';
import type { GameState, Order } from './types';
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
  p: z.array(z.string().max(40)).max(6),
  c: z.string().max(40).optional(),
  g: z.string().max(40).optional(),
  sim: z.boolean().optional(),
  w: z.string().regex(/^\d{4}-W\d{2}$/).optional(),
  dt: z.string().max(40),
  /** The commander's sealed orders, turn by turn. A simulated battle carries none: the bot's orders can be worked out again. */
  l: z.array(packedTurn).max(60).optional(),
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
export function kindOf(payload: unknown): 'score' | 'duel' | 'coop' | undefined {
  const k = typeof payload === 'object' && payload !== null ? (payload as { k?: unknown }).k : undefined;
  return k === 's' ? 'score' : k === 'd' ? 'duel' : k === 'c' ? 'coop' : undefined;
}

export interface PostDeps {
  base: Content;
  data: GameData;
  missions: readonly MissionData[];
  gambits: readonly Gambit[];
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
export function refight(deps: PostDeps, mission: MissionData, sheet: Sheet, c: Pick<ScoreCode, 'd' | 's' | 'p' | 'c' | 'g' | 'sim' | 'w' | 'l'>): GameState {
  const built = buildBattle(deps.base, deps.data, mission, sheet, c.p, c.w ? levelOf(sheet) : undefined);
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
  let mission = deps.missions.find((m) => m.id === c.m);
  if (c.w) {
    const d = dispatchFor(deps.missions, c.w);
    if (!d || d.mission.id !== c.m || d.seed !== c.s || d.difficulty !== c.d) return { ok: false, error: 'That code does not match the Weekly Dispatch it names.' };
    mission = d.mission;
  }
  if (!mission) return { ok: false, error: 'That score is for a battle this game does not know.' };
  if (!validParty(deps.base, mission, c.p)) return { ok: false, error: 'The party in that code does not fit the mission.' };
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
      ...(c.c ? { choice: c.c } : {}),
      ...(c.g ? { gambit: c.g } : {}),
      ...(c.sim ? { simulated: true } : {}),
      ...(c.w ? { week: c.w } : {}),
      shared: true,
      date: c.dt,
    },
  };
}
