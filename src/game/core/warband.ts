import { z } from 'zod';
import { planOrders } from './ai';
import { isActive } from './board';
import { buildBattle, derive, FORM_PREFIX, HERO_TEMPLATE_ID, heroTemplate, sheetSchema, validateSheet } from './character';
import { RULES_VERSION, createGame, resolveTurn, type Content, type GameOptions, type PartyMember } from './game';
import { applyCallings, callingsSchema, castCommander, castSeatProblem, castSeatSchema, mergeCallings } from './calling';
import { callingsOk, pack, packOrders, packedTurn, unpackOrders, type PackedOrder, type PostDeps } from './post';
import type { MissionData } from './schemas';
import { distance, offsetToAxial } from './hex';
import { TERRAIN, TERRAIN_CODES, type Difficulty, type GameEvent, type GameState, type Order, type Unit } from './types';

/**
 * The warband: co-op by post for two to six players, each on their own device.
 *
 * One code format carries the whole game, so it works by link through any group chat and
 * through a live room alike. Every device holds the same game and merges what it is sent:
 * seats, the turn log and the sealed orders for the turn in hand. Merging is commutative and
 * idempotent, and any device that holds every seat's orders resolves the turn the same way.
 * Every payload is untrusted. It must pass a schema and the game replays it before it believes it.
 */
export const WARBAND_MIN = 2;
export const WARBAND_MAX = 6;
const MAX_TURNS = 60;

/** A first name as the game takes it: it starts with a letter, then letters, digits, a hyphen, apostrophe or space. The default "Player 1" has a digit. */
export const FIRST_NAME = /^\p{L}[\p{L}\p{N}' -]{0,19}$/u;
const nameSchema = z.string().min(1).max(20).regex(FIRST_NAME);

/** A seat. `c` marks one of the family in it as a commander, built at the mission's level from the calling it carries. */
const seatSchema = z.object({ n: nameSchema, sh: sheetSchema, p: z.array(z.string().max(40)).max(1), y: callingsSchema.optional(), c: castSeatSchema.optional() });
export type WarbandSeat = z.infer<typeof seatSchema>;

const seatKey = z.string().regex(/^[0-5]$/);

export const warbandSchema = z
  .object({
    k: z.literal('w'),
    r: z.number().int(),
    id: z.string().regex(/^[a-z0-9]{6,12}$/),
    s: z.number().int().nonnegative(),
    m: z.string().max(40),
    d: z.enum(['easy', 'normal', 'hard']),
    n: z.number().int().min(WARBAND_MIN).max(WARBAND_MAX),
    /** The name of each seat: the player in it, or the name the seat carries while it is open. */
    nm: z.array(nameSchema).min(WARBAND_MIN).max(WARBAND_MAX),
    pl: z.array(seatSchema.nullable()).min(WARBAND_MIN).max(WARBAND_MAX),
    /** Each resolved turn: one packed order list for every seat. */
    l: z.array(z.array(packedTurn).min(WARBAND_MIN).max(WARBAND_MAX)).max(MAX_TURNS),
    /** Sealed orders for the turn in hand, by seat. */
    q: z.record(seatKey, packedTurn),
    /** The seat that sent this code. */
    f: z.number().int().min(0).max(WARBAND_MAX - 1),
  })
  .superRefine((g, ctx) => {
    const bad = (message: string): void => ctx.addIssue({ code: 'custom', message });
    if (g.nm.length !== g.n || g.pl.length !== g.n) bad('seat count');
    if (new Set(g.nm.map((x) => x.toLowerCase())).size !== g.nm.length) bad('names');
    if (g.l.some((t) => t.length !== g.n)) bad('log');
    if (Object.keys(g.q).some((k) => Number(k) >= g.n)) bad('sealed');
    if (g.f >= g.n) bad('sender');
    if ((g.l.length > 0 || Object.keys(g.q).length > 0) && g.pl.some((p) => !p)) bad('early orders');
  });
export type WarbandGame = z.infer<typeof warbandSchema>;
export type WarbandCheck = { ok: true; game: WarbandGame } | { ok: false; error: string };

/**
 * Companions for a seat. Every mission has four places on the field.
 * Two seats keep a commander and a companion each. Three seats put a commander in three places and the host's companion in the fourth.
 * Four seats are four commanders and no companions.
 * Five and six seats are all commanders too. The field gains a place for each seat past the fourth: see extraStarts.
 */
export const warbandMates = (n: number, seat: number): number => (n === 2 ? 1 : n === 3 && seat === 0 ? 1 : 0);
/**
 * Enemy hit points added for each seat count, set by fighting the bot's orders over every seat.
 * Two seats match the old shared command. A commander is worth more than a companion, so four commanders face the most.
 * Three seats field one commander fewer than four, so they face the least.
 * Five and six seats field more than the mission was laid out for, so they face far more.
 */
export const WARBAND_ENEMY_HP_PCT: Record<number, number> = { 2: 15, 3: 10, 4: 35, 5: 70, 6: 180 };

/**
 * Places on the field for the seats past the mission's own. A mission is laid out for four.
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

/** The template a seat's commander is built as. Seat 0 holds the usual hero place. */
/** The name an open seat carries until someone sits in it. The seat then takes that player's name. */
export const openSeatName = (seat: number): string => `Seat ${seat + 1}`;

export const seatTemplateId = (seat: number): string => (seat === 0 ? HERO_TEMPLATE_ID : `hero-seat-${seat}`);

/** A short random id for a new game. */
export function newWarbandId(random: () => number = Math.random): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 8; i++) id += letters[Math.floor(random() * letters.length)]!;
  return id;
}

/** Check a warband code: the schema, the edition, every claimed commander and companion, and the mission. */
export function readWarband(deps: PostDeps, payload: unknown): WarbandCheck {
  const parsed = warbandSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: 'The code does not hold a valid game.' };
  const g = parsed.data;
  if (g.r !== RULES_VERSION) return { ok: false, error: 'That game was begun under a different edition of the rules. Everyone needs the same version of the game.' };
  if (!deps.missions.some((m) => m.id === g.m)) return { ok: false, error: 'That game is for a mission this game does not know.' };
  const mates = new Set<string>();
  const level = deps.missions.find((m) => m.id === g.m)?.level ?? 1;
  // One of each: a person the family holds is in a battle once, as a commander or as a companion.
  const commanding = new Map<string, string>();
  for (const seat of g.pl) {
    if (!seat?.c) continue;
    if (commanding.has(seat.c.id)) return { ok: false, error: `${seat.n} is in that game twice. One of the two players needs to pick someone else.` };
    commanding.set(seat.c.id, seat.n);
  }
  for (const [i, seat] of g.pl.entries()) {
    if (!seat) continue;
    if (seat.n !== g.nm[i]) return { ok: false, error: 'A seat in that code does not carry its own name.' };
    const problems = validateSheet(deps.data, seat.sh);
    if (problems.length) return { ok: false, error: `A commander in that code breaks the rules: ${problems[0]}` };
    const wrong = seat.c ? castSeatProblem(deps.data, deps.base, seat.n, seat.sh, seat.c, level) : undefined;
    if (wrong) return { ok: false, error: wrong };
    // A companion who shares a commander's name would stand on the field as a second one of them, whoever the commander is.
    const twice = seat.p.map((id) => deps.base.templates[id]?.name).find((name) => !!name && g.nm.some((x) => x.toLowerCase() === name.toLowerCase()));
    if (twice) return { ok: false, error: `${twice} is in that game twice: once as a commander and once as a companion.` };
    const known = seat.p.every((id) => !!deps.base.templates[id] && id !== HERO_TEMPLATE_ID && !id.startsWith(FORM_PREFIX));
    const size = warbandMates(g.n, i);
    if (seat.p.length !== size || new Set(seat.p).size !== size || !known) return { ok: false, error: 'A party in that code does not fit the game.' };
    if (!callingsOk(deps, seat.y)) return { ok: false, error: 'A companion in that code has a calling this game does not know.' };
    for (const id of seat.p) {
      if (mates.has(id)) return { ok: false, error: 'Two seats in that code chose the same companion.' };
      mates.add(id);
    }
  }
  return { ok: true, game: g };
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The game in one fixed order, so that two copies that agree also compare equal. */
function tidy(g: WarbandGame): WarbandGame {
  const q: Record<string, PackedOrder[]> = {};
  for (const k of Object.keys(g.q).sort()) q[k] = g.q[k]!;
  return { ...g, q };
}

export const sameWarband = (a: WarbandGame, b: WarbandGame): boolean => same(tidy(a), tidy(b));

export type Merged = { ok: true; game: WarbandGame } | { ok: false; error: string };

/**
 * Join two copies of one game. Seats and sealed orders are unioned. The longer log wins, and the shorter must be its start.
 * Sealed orders belong to the turn in hand, so those from a copy that is a turn behind are dropped.
 * It does not resolve a turn. Call advanceWarband on the result.
 */
export function mergeWarband(mine: WarbandGame, theirs: WarbandGame): Merged {
  if (mine.id !== theirs.id || mine.s !== theirs.s || mine.m !== theirs.m || mine.d !== theirs.d || mine.n !== theirs.n || mine.r !== theirs.r) return { ok: false, error: 'That code belongs to a different game.' };
  // A seat takes the name of whoever sits in it, so two copies may differ where one has a seat filled and the other has it open.
  for (let i = 0; i < mine.n; i++) {
    if (mine.nm[i] !== theirs.nm[i] && !mine.pl[i] && !theirs.pl[i]) return { ok: false, error: 'That code names different players, so it is from another game.' };
  }
  const [long, short] = mine.l.length >= theirs.l.length ? [mine, theirs] : [theirs, mine];
  for (let i = 0; i < short.l.length; i++) if (!same(short.l[i], long.l[i])) return { ok: false, error: `The two games disagree about turn ${i + 1}. One of the two codes is from a different game.` };
  // Two people can take the same seat from the same invite, each on their own device. Every device must then
  // settle on the same one of the two, whatever order the codes reach it in. Once a turn is on the log, the
  // seats that fought it stand. Before that, the claim that sorts first as text wins.
  const pl: (WarbandGame['pl'][number])[] = [];
  const lost = new Set<number>();
  for (let i = 0; i < mine.n; i++) {
    const a = mine.pl[i] ?? null;
    const b = theirs.pl[i] ?? null;
    if (a && b && !same(a, b)) {
      const keep = long.l.length > 0 && mine.l.length !== theirs.l.length ? (long.pl[i] ?? a) : JSON.stringify(a) <= JSON.stringify(b) ? a : b;
      pl.push(keep);
      lost.add(i);
    } else pl.push(a ?? b);
  }
  // Two people can also take the same name in different seats. Before a turn is on the log, the lower seat keeps
  // the name and the higher seat opens again, on every device alike.
  if (long.l.length === 0) {
    const held = new Set<string>();
    for (let i = 0; i < mine.n; i++) {
      const key = pl[i]?.n.toLowerCase();
      if (key === undefined) continue;
      if (held.has(key)) {
        pl[i] = null;
        lost.add(i);
      } else held.add(key);
    }
  }
  const nm = pl.map((p, i) => p?.n ?? (!mine.pl[i] ? mine.nm[i]! : !theirs.pl[i] ? theirs.nm[i]! : openSeatName(i)));
  if (new Set(nm.map((x) => x.toLowerCase())).size !== nm.length) return { ok: false, error: 'Two players in that code carry the same name.' };
  const q: Record<string, PackedOrder[]> = {};
  for (const side of [mine, theirs]) {
    if (side.l.length !== long.l.length) continue;
    for (const [k, orders] of Object.entries(side.q)) {
      // Orders sealed for a seat by the claim that lost are not the seat's orders.
      if (lost.has(Number(k)) && !same(side.pl[Number(k)], pl[Number(k)])) continue;
      if (q[k] && !same(q[k], orders)) return { ok: false, error: `${mine.nm[Number(k)]} sealed two different sets of orders for turn ${long.l.length + 1}.` };
      q[k] = orders;
    }
  }
  return { ok: true, game: tidy({ ...long, nm, pl, q, f: Math.max(mine.f, theirs.f) }) };
}

export interface WarbandBattle {
  mission: MissionData;
  difficulty: Difficulty;
  content: Content;
  opts: GameOptions;
  n: number;
  /** The seat that commands each place in the party, in the order the units stand on the field. */
  owners: number[];
}

/** The field. It needs every seat claimed. */
export function warbandBattle(deps: PostDeps, g: WarbandGame): WarbandBattle | undefined {
  const mission = deps.missions.find((m) => m.id === g.m);
  if (!mission || g.pl.length !== g.n || g.pl.some((p) => !p)) return undefined;
  const seats = g.pl.map((p) => p!);
  // Every device builds the same units: the callings travel with each seat.
  const base = applyCallings(deps.base, deps.data, mergeCallings(seats.map((s) => s.y)));
  const built = buildBattle(base, deps.data, mission, seats[0]!.sh);
  const templates = { ...built.content.templates };
  const members: { member: PartyMember; seat: number }[] = [];
  for (const [i, d] of seats.entries()) {
    const id = seatTemplateId(i);
    // One of the family in a seat commands as themselves: the calling's commander with their own title, token and gift.
    if (d.c) templates[id] = { ...castCommander(deps.data, deps.base, d.c.id, d.sh), id };
    else if (i > 0) templates[id] = { ...heroTemplate(deps.data, d.sh), id };
    const stats = derive(deps.data, d.sh);
    members.push({ member: { templateId: id, name: d.n, hero: true, items: stats.startItems }, seat: i });
    for (const mate of d.p) members.push({ member: { templateId: mate, name: deps.base.templates[mate]?.name ?? mate, morale: stats.companionMorale }, seat: i });
  }
  // The mission's hero place goes to the first commander. The other places fill in order.
  const heroAt = Math.max(0, mission.party.findIndex((slot) => slot.hero));
  const rest = members.slice(1);
  // A warband of five or six stands on the mission's four places and on one more for each seat past the fourth.
  const more = extraStarts(mission, members.length - mission.party.length);
  const field: MissionData = more.length ? { ...mission, party: [...mission.party, ...more.map((at) => ({ templateId: HERO_TEMPLATE_ID, at }))] } : mission;
  const placed = field.party.map((_, i) => (i === heroAt ? members[0] : rest.shift())).filter((m) => !!m);
  return {
    mission: field,
    difficulty: g.d,
    content: { ...base, templates },
    opts: { ...built.opts, party: placed.map((p) => p.member), enemyHpPct: (built.opts.enemyHpPct ?? 0) + (WARBAND_ENEMY_HP_PCT[g.n] ?? 15) },
    n: g.n,
    owners: placed.map((p) => p.seat),
  };
}

/** Which seat commands a unit. A summoned unit follows its summoner. An enemy has no seat. */
export function warbandSeat(b: Pick<WarbandBattle, 'owners'>, state: GameState, unit: Unit): number | undefined {
  let u: Unit | undefined = unit;
  for (let i = 0; u?.summonerId && i < 8; i++) u = state.units.find((x) => x.id === u!.summonerId);
  if (!u || u.side !== 'player') return undefined;
  const at = state.units.filter((x) => x.side === 'player' && !x.summonerId).findIndex((x) => x.id === u!.id);
  return at >= 0 ? b.owners[at] : undefined;
}

/** Whether a seat still has anyone on its feet. A seat without is sealed for it, so the game never waits on a fallen player. */
export function seatStanding(b: Pick<WarbandBattle, 'owners'>, state: GameState, seat: number): boolean {
  return state.units.some((u) => isActive(u) && warbandSeat(b, state, u) === seat);
}

/** The seats whose orders the turn still waits for. */
export function warbandWaiting(b: WarbandBattle, g: WarbandGame, state: GameState): number[] {
  if (state.outcome !== 'ongoing') return [];
  const waiting: number[] = [];
  for (let i = 0; i < g.n; i++) if (!g.q[String(i)] && seatStanding(b, state, i)) waiting.push(i);
  return waiting;
}

/** Resolve one turn from each seat's sealed orders. Each seat's orders count only for the units it commands. The computer leads the enemy. */
export function stepWarband(b: WarbandBattle, state: GameState, orders: readonly (readonly Order[])[]): { state: GameState; events: GameEvent[] } {
  const own = (list: readonly Order[], seat: number): Order[] =>
    list.filter((o) => {
      const u = state.units.find((x) => x.id === o.unitId);
      return !!u && warbandSeat(b, state, u) === seat;
    });
  const player = orders.flatMap((list, seat) => own(list, seat));
  return resolveTurn(b.content, state, player, planOrders(b.content, state, 'enemy', state.difficulty));
}

/** Rebuild a game by replaying its log. Also gives the state before the last turn and that turn's events, for the report. */
export function replayWarband(b: WarbandBattle, g: WarbandGame): { state: GameState; before?: GameState; events?: GameEvent[] } {
  let state = createGame(b.mission, b.content, b.difficulty, g.s, b.opts);
  let before: GameState | undefined;
  let events: GameEvent[] | undefined;
  for (const turn of g.l) {
    if (state.outcome !== 'ongoing') break;
    before = state;
    const r = stepWarband(b, state, turn.map((t) => unpackOrders(t)));
    state = r.state;
    events = r.events;
  }
  return { state, ...(before && events ? { before, events } : {}) };
}

/**
 * Resolve every turn whose orders are all in. Any device that holds the same orders gets the same game.
 * Returns the game as it now stands, and how many turns were resolved.
 */
export function advanceWarband(b: WarbandBattle, g: WarbandGame): { game: WarbandGame; resolved: number } {
  let game = g;
  let resolved = 0;
  let state = replayWarband(b, game).state;
  while (state.outcome === 'ongoing' && game.l.length < MAX_TURNS && warbandWaiting(b, game, state).length === 0) {
    const turn = Array.from({ length: game.n }, (_, i): PackedOrder[] => game.q[String(i)] ?? []);
    state = stepWarband(b, state, turn.map((t) => unpackOrders(t))).state;
    game = { ...game, l: [...game.l, turn], q: {} };
    resolved++;
  }
  return { game: tidy(game), resolved };
}

/** Put a seat's sealed orders into the game. */
export function sealWarband(g: WarbandGame, seat: number, orders: readonly Order[]): WarbandGame {
  return tidy({ ...g, q: { ...g.q, [String(seat)]: packOrders(orders) }, f: seat });
}

/** Put a commander in an open seat. */
export function claimWarband(g: WarbandGame, seat: number, who: WarbandSeat): WarbandGame {
  if (g.pl[seat]) return { ...g, f: seat };
  return { ...g, nm: g.nm.map((n, i) => (i === seat ? who.n : n)), pl: g.pl.map((p, i) => (i === seat ? who : p)), f: seat };
}

/** A fresh game with the host in seat 0. */
export function startWarband(init: { id: string; seed: number; mission: string; difficulty: Difficulty; names: string[]; host: WarbandSeat }): WarbandGame {
  return {
    k: 'w',
    r: RULES_VERSION,
    id: init.id,
    s: init.seed,
    m: init.mission,
    d: init.difficulty,
    n: init.names.length,
    nm: init.names,
    pl: init.names.map((_, i) => (i === 0 ? init.host : null)),
    l: [],
    q: {},
    f: 0,
  };
}

export const packWarband = (g: WarbandGame): string => pack(tidy(g));

/** The seats still open. */
export const openSeats = (g: WarbandGame): number[] => g.pl.flatMap((p, i) => (p ? [] : [i]));
