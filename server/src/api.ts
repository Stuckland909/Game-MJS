import { z } from 'zod';
import { RULES_VERSION } from '../../src/game/core/game';
import { confirmScore, kindOf, unpack, type PostDeps } from '../../src/game/core/post';

/**
 * Stage 3: the online board and the live rooms. This file is the whole of the server's rules
 * and knows nothing of Cloudflare. It takes a web Request and gives back a Response, and it
 * reaches the outside world only through the Store and the clock it is handed. That keeps it
 * testable with a store held in memory.
 *
 * The four standing rules:
 *  - authentication: every write carries a signed token that names one registered player.
 *  - input validation: every body and query is checked against a schema before use.
 *  - rate limiting: every route counts requests by player or by address.
 *  - audit logging: every write, refusal and limit is recorded.
 * A score is never taken on trust. The battle is fought again from the orders in the code,
 * and only a win with the same score is stored.
 */

export const MAX_BODY = 70_000;
export const TOKEN_DAYS = 180;
export const BOARD_SIZE = 50;

export interface Player {
  id: string;
  name: string;
  created: number;
}

export interface ScoreRow {
  playerId: string;
  missionId: string;
  difficulty: 'easy' | 'normal' | 'hard';
  /** The Weekly Dispatch the score was won on, or an empty string. */
  week: string;
  total: number;
  commander: string;
  className: string;
  specialisation: string;
  level: number;
  simulated: boolean;
  /** SHA-256 of the code. One code is accepted once, from one player. */
  codeHash: string;
  created: number;
}

export interface BoardRow {
  name: string;
  commander: string;
  className: string;
  specialisation: string;
  level: number;
  total: number;
  simulated: boolean;
  created: number;
}

export interface AuditRow {
  at: number;
  action: string;
  ok: boolean;
  playerId: string;
  /** A keyed hash of the address. The address itself is never stored. */
  addr: string;
  detail: string;
}

export interface Store {
  addPlayer(p: Player): Promise<void>;
  getPlayer(id: string): Promise<Player | undefined>;
  /** Remove a player and every score they hold. */
  removePlayer(id: string): Promise<void>;
  /** Count one request in a window and return the count so far, this one included. */
  hit(bucket: string, key: string, windowStart: number): Promise<number>;
  /** Has this code been stored before, by anyone? */
  hasCode(codeHash: string): Promise<boolean>;
  /** Store a score if it beats the player's best for that battle. Returns true when it is the new best. */
  saveBest(row: ScoreRow): Promise<boolean>;
  board(q: { missionId: string; difficulty: string; week: string; limit: number }): Promise<BoardRow[]>;
  audit(row: AuditRow): Promise<void>;
  /** Keep one line of the visit log. */
  visit(row: VisitRow): Promise<void>;
  /** The newest lines of the visit log, newest first. */
  visits(limit: number): Promise<VisitRow[]>;
}

/**
 * One line of the visit log: the game was opened, or a battle began or ended, on one device.
 * It holds a random number the device made for itself, the first name of the commander in hand and the battle.
 * It holds no address, no account and no code.
 */
export interface VisitRow {
  at: number;
  device: string;
  kind: VisitKind;
  name: string;
  mission: string;
  mode: string;
  level: number;
}
export const VISIT_KINDS = ['open', 'battle', 'won', 'lost'] as const;
export type VisitKind = (typeof VISIT_KINDS)[number];
/** The lines the private page shows. */
export const VISITS_SHOWN = 500;

export interface ApiEnv {
  store: Store;
  /** The signing secret. It never leaves the server. */
  secret: string;
  /** Sites allowed to call the server from a browser. */
  origins: readonly string[];
  /** The caller's address, as the platform reports it. */
  addr: string;
  now: () => number;
  deps: PostDeps;
  /** The key that opens the visit log. Set with `wrangler secret put VISITS_KEY`. With none, or a short one, the log is shut. */
  visitsKey?: string | undefined;
}

/** Requests allowed in each window, by route. */
export const LIMITS = {
  // One house shares one address. Ten players at one table may each sign in on a phone and again on a second device.
  register: { max: 20, seconds: 3600 },
  scoreByPlayer: { max: 20, seconds: 3600 },
  scoreByAddr: { max: 40, seconds: 3600 },
  board: { max: 120, seconds: 60 },
  // Ten players in one house each join a room, and join again when a phone sleeps.
  room: { max: 60, seconds: 3600 },
  remove: { max: 5, seconds: 3600 },
  // A long evening of play is some tens of battles. A visit is a line, so this only stops a flood.
  visit: { max: 300, seconds: 3600 },
  // Reading the log asks for a key. Few tries an hour stop anyone guessing it.
  visits: { max: 20, seconds: 3600 },
} as const;

/** A first name: letters, with a hyphen, apostrophe or space inside. No surnames are asked for and none are needed. */
export const nameSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^\p{L}[\p{L}' -]*$/u);

const registerSchema = z.object({ name: nameSchema }).strict();
const scoreSchema = z.object({ code: z.string().min(8).max(60_000) }).strict();
const boardSchema = z.object({
  mission: z.string().regex(/^[a-z0-9][a-z0-9:-]{1,63}$/),
  difficulty: z.enum(['easy', 'normal', 'hard']).default('normal'),
  week: z
    .string()
    .regex(/^\d{4}-W\d{2}$/)
    .optional(),
});
const visitSchema = z
  .object({
    d: z.string().regex(/^[a-z0-9]{12}$/),
    k: z.enum(VISIT_KINDS),
    n: nameSchema.optional(),
    m: z.string().regex(/^[a-z0-9][a-z0-9:-]{1,63}$/).optional(),
    o: z.enum(['campaign', 'drill', 'weekly', 'skirmish', 'dungeon', 'together']).optional(),
    l: z.number().int().min(1).max(20).optional(),
  })
  .strict();
/** The shortest visits key the server accepts. A shorter one leaves the log shut. */
export const VISITS_KEY_MIN = 16;
export const roomCodeSchema = z.string().regex(/^[A-HJ-NP-Z2-9]{6}$/);

const encoder = new TextEncoder();
const hex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(secret: string, text: string): Promise<string> {
  return hex(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(text)));
}

export async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

/** The address as the audit log and the limiter know it: a keyed hash, cut short. */
export async function addrKey(secret: string, addr: string): Promise<string> {
  return (await sign(secret, `addr:${addr}`)).slice(0, 24);
}

/** A token names a player and a day it runs out. The signature covers both. */
export async function makeToken(secret: string, playerId: string, expires: number): Promise<string> {
  const body = `${playerId}.${expires}`;
  return `${body}.${await sign(secret, `token:${body}`)}`;
}

/** The player a token names, when the signature holds and the day has not passed. The comparison runs in constant time. */
export async function readToken(secret: string, token: string, now: number): Promise<string | undefined> {
  const m = /^([a-f0-9]{32})\.(\d{10,13})\.([a-f0-9]{64})$/.exec(token);
  if (!m) return undefined;
  const [, playerId, expires, signature] = m as unknown as [string, string, string, string];
  const bytes = new Uint8Array(signature.match(/../g)!.map((h) => parseInt(h, 16)));
  const good = await crypto.subtle.verify('HMAC', await hmacKey(secret), bytes, encoder.encode(`token:${playerId}.${expires}`));
  return good && Number(expires) > now ? playerId : undefined;
}

export function newId(): string {
  return hex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
}

interface Ctx {
  env: ApiEnv;
  addr: string;
  origin: string | null;
}

function reply(c: Ctx, status: number, body: unknown, extra: Record<string, string> = {}): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
    ...extra,
  };
  if (c.origin && c.env.origins.includes(c.origin)) headers['Access-Control-Allow-Origin'] = c.origin;
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

const fail = (c: Ctx, status: number, error: string, extra: Record<string, string> = {}): Response => reply(c, status, { ok: false, error }, extra);

async function note(c: Ctx, action: string, ok: boolean, playerId = '', detail = ''): Promise<void> {
  // The log must never stop a request, and it never holds a code, a token or an address.
  try {
    await c.env.store.audit({ at: c.env.now(), action, ok, playerId, addr: c.addr, detail: detail.slice(0, 200) });
  } catch {
    /* a failed log line is dropped */
  }
}

/** Count this request. False means the caller is over the limit for the window. */
async function allow(c: Ctx, bucket: keyof typeof LIMITS, key: string): Promise<boolean> {
  const { max, seconds } = LIMITS[bucket];
  const window = Math.floor(c.env.now() / (seconds * 1000)) * seconds * 1000;
  return (await c.env.store.hit(bucket, key, window)) <= max;
}

async function limited(c: Ctx, bucket: keyof typeof LIMITS, playerId = ''): Promise<Response> {
  await note(c, `limit.${bucket}`, false, playerId);
  return fail(c, 429, 'Too many requests. Try again later.', { 'Retry-After': String(LIMITS[bucket].seconds) });
}

/** Read a JSON body of bounded size. Anything else is refused before it is parsed. */
async function readJson(req: Request): Promise<unknown | undefined> {
  if (!(req.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) return undefined;
  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BODY) return undefined;
  const text = await req.text();
  if (text.length > MAX_BODY) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** The player a request speaks for, from its bearer token. The player must still exist. */
export async function playerOf(env: ApiEnv, token: string | null): Promise<Player | undefined> {
  const id = token ? await readToken(env.secret, token, env.now()) : undefined;
  return id ? env.store.getPlayer(id) : undefined;
}

const bearer = (req: Request): string | null => /^Bearer (\S{1,200})$/.exec(req.headers.get('Authorization') ?? '')?.[1] ?? null;

async function register(c: Ctx, req: Request): Promise<Response> {
  if (!(await allow(c, 'register', c.addr))) return limited(c, 'register');
  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    await note(c, 'register', false, '', 'bad name');
    return fail(c, 400, 'Send a first name of 1 to 20 letters.');
  }
  const player: Player = { id: newId(), name: parsed.data.name, created: c.env.now() };
  await c.env.store.addPlayer(player);
  const expires = c.env.now() + TOKEN_DAYS * 86_400_000;
  await note(c, 'register', true, player.id);
  return reply(c, 201, { ok: true, id: player.id, name: player.name, token: await makeToken(c.env.secret, player.id, expires), expires });
}

async function submit(c: Ctx, req: Request): Promise<Response> {
  const player = await playerOf(c.env, bearer(req));
  if (!player) {
    await note(c, 'score', false, '', 'no valid token');
    return fail(c, 401, 'Sign in again. The token is missing, wrong or out of date.');
  }
  if (!(await allow(c, 'scoreByPlayer', player.id)) || !(await allow(c, 'scoreByAddr', c.addr))) return limited(c, 'scoreByPlayer', player.id);
  const parsed = scoreSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    await note(c, 'score', false, player.id, 'bad body');
    return fail(c, 400, 'Send a score code.');
  }
  const opened = unpack(parsed.data.code);
  if (!opened.ok || kindOf(opened.payload) !== 'score') {
    await note(c, 'score', false, player.id, 'not a score code');
    return fail(c, 400, 'That is not a score code.');
  }
  const codeHash = await sha256(parsed.data.code.replace(/\s+/g, ''));
  if (await c.env.store.hasCode(codeHash)) {
    await note(c, 'score', false, player.id, 'code seen before');
    return fail(c, 409, 'That score is already on the board.');
  }
  // The battle is fought again here. The total in the code is only a claim until the replay agrees.
  const check = confirmScore(c.env.deps, opened.payload);
  if (!check.ok) {
    await note(c, 'score', false, player.id, check.error);
    return fail(c, 422, check.error);
  }
  const e = check.entry;
  const best = await c.env.store.saveBest({
    playerId: player.id,
    missionId: e.missionId,
    difficulty: e.difficulty,
    week: e.week ?? '',
    total: e.total,
    commander: e.name.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 20),
    className: e.className,
    specialisation: e.specialisation ?? '',
    level: e.level,
    simulated: e.simulated === true,
    codeHash,
    created: c.env.now(),
  });
  await note(c, 'score', true, player.id, `${e.missionId} ${e.difficulty} ${e.total}`);
  return reply(c, 200, { ok: true, missionId: e.missionId, difficulty: e.difficulty, total: e.total, best });
}

async function board(c: Ctx, url: URL): Promise<Response> {
  if (!(await allow(c, 'board', c.addr))) return limited(c, 'board');
  const parsed = boardSchema.safeParse({
    mission: url.searchParams.get('mission') ?? '',
    difficulty: url.searchParams.get('difficulty') ?? undefined,
    week: url.searchParams.get('week') ?? undefined,
  });
  if (!parsed.success) return fail(c, 400, 'Name a mission, and a difficulty of easy, normal or hard.');
  const q = parsed.data;
  const rows = await c.env.store.board({ missionId: q.mission, difficulty: q.difficulty, week: q.week ?? '', limit: BOARD_SIZE });
  return reply(c, 200, { ok: true, mission: q.mission, difficulty: q.difficulty, week: q.week ?? null, rows }, { 'Cache-Control': 'public, max-age=60' });
}

/** Two texts compared in time that does not depend on where they first differ. */
async function sameText(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/** Keep one line of the visit log. Only the game's own site may write one, and a bad line is dropped without a word. */
async function visit(c: Ctx, req: Request): Promise<Response> {
  if (!c.origin || !c.env.origins.includes(c.origin)) return fail(c, 403, 'Only the game may do that.');
  if (!(await allow(c, 'visit', c.addr))) return limited(c, 'visit');
  const parsed = visitSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(c, 400, 'That visit is not one the game sends.');
  const v = parsed.data;
  await c.env.store.visit({ at: c.env.now(), device: v.d, kind: v.k, name: v.n ?? '', mission: v.m ?? '', mode: v.o ?? '', level: v.l ?? 0 });
  return reply(c, 200, { ok: true });
}

/** The visit log, for the one who holds the key. */
async function visits(c: Ctx, req: Request): Promise<Response> {
  const key = c.env.visitsKey ?? '';
  if (key.length < VISITS_KEY_MIN) return fail(c, 503, 'The visit log is not set up. Set VISITS_KEY on the server.');
  if (!(await allow(c, 'visits', c.addr))) return limited(c, 'visits');
  const given = bearer(req) ?? '';
  if (!given || !(await sameText(given, key))) {
    await note(c, 'visits', false);
    return fail(c, 401, 'That key does not open the visit log.');
  }
  await note(c, 'visits', true);
  return reply(c, 200, { ok: true, rows: await c.env.store.visits(VISITS_SHOWN) });
}

async function removeMe(c: Ctx, req: Request): Promise<Response> {
  const player = await playerOf(c.env, bearer(req));
  if (!player) {
    await note(c, 'remove', false, '', 'no valid token');
    return fail(c, 401, 'Sign in again. The token is missing, wrong or out of date.');
  }
  if (!(await allow(c, 'remove', c.addr))) return limited(c, 'remove', player.id);
  await c.env.store.removePlayer(player.id);
  await note(c, 'remove', true, player.id);
  return reply(c, 200, { ok: true });
}

/**
 * May this request open a live room? Returns the player and the room code, or the refusal to send.
 * A browser cannot set headers on a WebSocket, so the token rides in the query string. The platform
 * adapter must not log the query.
 */
export async function admitToRoom(req: Request, env: ApiEnv): Promise<{ player: Player; code: string } | Response> {
  const url = new URL(req.url);
  const c: Ctx = { env, addr: await addrKey(env.secret, env.addr), origin: req.headers.get('Origin') };
  // A WebSocket handshake is not covered by CORS, so the Origin is checked by hand.
  if (!c.origin || !env.origins.includes(c.origin)) return fail(c, 403, 'This site may not open a room.');
  const code = roomCodeSchema.safeParse(url.pathname.split('/')[3] ?? '');
  if (!code.success) return fail(c, 400, 'A room code is six letters and digits.');
  const player = await playerOf(env, url.searchParams.get('t'));
  if (!player) {
    await note(c, 'room', false, '', 'no valid token');
    return fail(c, 401, 'Sign in again. The token is missing, wrong or out of date.');
  }
  if (!(await allow(c, 'room', player.id))) return limited(c, 'room', player.id);
  await note(c, 'room', true, player.id, code.data);
  return { player, code: code.data };
}

/** Seats in a live room, and the codes a room keeps: the newest from each seat. */
export const ROOM_SEATS = 10;

/** Which kept codes to delete so that no more than `max` stay. The oldest go first. */
export function keptToDrop(kept: readonly (readonly [string, { at: number }])[], max: number): string[] {
  return [...kept]
    .sort((a, b) => a[1].at - b[1].at)
    .slice(0, Math.max(0, kept.length - max))
    .map(([key]) => key);
}

/** Messages one seat may send in a room in all, and in any one short window. */
export const ROOM_MAX_MESSAGES = 400;
export const ROOM_BURST = 6;
export const ROOM_BURST_MS = 10_000;

/** One seat's count of messages. The room keeps it with the socket, so it survives hibernation. */
export interface Seat {
  id: string;
  sent: number;
  windowStart: number;
  inWindow: number;
}

/** Count one message against a seat. Returns the seat as it now stands, or why the message is refused. */
export function countMessage(seat: Seat, now: number): Seat | string {
  if (seat.sent >= ROOM_MAX_MESSAGES) return 'This room has passed all it will pass.';
  const fresh = now - seat.windowStart >= ROOM_BURST_MS;
  const inWindow = fresh ? 1 : seat.inWindow + 1;
  if (inWindow > ROOM_BURST) return 'Too fast.';
  return { id: seat.id, sent: seat.sent + 1, windowStart: fresh ? now : seat.windowStart, inWindow };
}

/**
 * A room passes play by post codes between up to ten seats and nothing else. It checks the shape of each
 * message, not the battle inside it: the receiving game replays every code before it trusts it, as
 * it does for a code that came by hand.
 */
export function relayable(text: unknown): text is string {
  if (typeof text !== 'string' || text.length > 60_000) return false;
  const opened = unpack(text);
  const kind = opened.ok ? kindOf(opened.payload) : undefined;
  return kind === 'duel' || kind === 'coop' || kind === 'warband';
}

export async function handleApi(req: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(req.url);
  const c: Ctx = { env, addr: await addrKey(env.secret, env.addr), origin: req.headers.get('Origin') };
  const route = `${req.method} ${url.pathname}`;
  try {
    if (req.method === 'OPTIONS') {
      // The preflight answer. Only the listed sites get the allow header, added by reply().
      return reply(c, 204, null, { 'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' });
    }
    switch (route) {
      case 'GET /api/health':
        return reply(c, 200, { ok: true, rules: RULES_VERSION });
      case 'POST /api/register':
        return await register(c, req);
      case 'POST /api/scores':
        return await submit(c, req);
      case 'GET /api/board':
        return await board(c, url);
      case 'DELETE /api/me':
        return await removeMe(c, req);
      case 'POST /api/visit':
        return await visit(c, req);
      case 'GET /api/visits':
        return await visits(c, req);
      default:
        return fail(c, 404, 'No such route.');
    }
  } catch {
    // Nothing about the fault goes to the caller.
    await note(c, 'error', false, '', route);
    return fail(c, 500, 'The server could not answer.');
  }
}
