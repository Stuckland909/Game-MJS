import { describe, expect, it } from 'vitest';
import { admitToRoom, countMessage, handleApi, keptToDrop, LIMITS, makeToken, readToken, relayable, ROOM_BURST, ROOM_BURST_MS, ROOM_MAX_MESSAGES, ROOM_SEATS, type ApiEnv, type Seat } from '../../server/src/api';
import { MemoryStore } from '../../server/src/memory';
import { chronicler, content, gameData, missions } from '../../src/game/config';
import { planOrders } from '../../src/game/core/ai';
import { buildBattle, levelOf, suggestedParty } from '../../src/game/core/character';
import { readyHero } from '../../src/game/core/duel';
import { RULES_VERSION, createGame, resolveTurn } from '../../src/game/core/game';
import type { ScoreEntry } from '../../src/game/core/hall';
import { encodeScore, pack, unpack, type PostDeps } from '../../src/game/core/post';
import { scoreBattle } from '../../src/game/core/score';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const SITE = 'https://game.example';
const m1 = missions[0]!;

/** A real win on mission 1, recorded the way the game records it. */
function wonCode(classId = 'wizard'): { code: string; total: number } {
  const hero = readyHero(gameData, classId, m1.level, 'Mark');
  const party = suggestedParty(content, gameData, m1, hero);
  const built = buildBattle(content, gameData, m1, hero, party);
  for (let seed = 1; seed < 60; seed++) {
    let s = createGame(m1, built.content, 'easy', seed * 7919, built.opts);
    while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 2), planOrders(built.content, s, 'enemy', 'easy')).state;
    if (s.outcome !== 'victory') continue;
    const entry: ScoreEntry = {
      missionId: m1.id, difficulty: 'easy', total: scoreBattle(m1, s).total, seed: seed * 7919, rulesVersion: RULES_VERSION, log: s.log,
      name: hero.name, race: hero.raceId, className: hero.classId, specialisation: hero.specId ?? null, level: levelOf(hero), sheet: hero, party, date: '2026-12-05T10:00:00.000Z',
    };
    return { code: encodeScore(entry)!, total: entry.total };
  }
  throw new Error('no win found');
}

function world(): { env: ApiEnv; store: MemoryStore; clock: { t: number } } {
  const store = new MemoryStore();
  const clock = { t: Date.UTC(2026, 11, 5, 10) };
  return { store, clock, env: { store, secret: 'test-secret-of-at-least-32-characters', origins: [SITE], addr: '203.0.113.7', now: () => clock.t, deps } };
}

const call = (env: ApiEnv, method: string, path: string, body?: unknown, token?: string, headers: Record<string, string> = {}): Promise<Response> =>
  handleApi(
    new Request(`https://api.example${path}`, {
      method,
      headers: { Origin: SITE, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    }),
    env,
  );

async function join(env: ApiEnv, name = 'Mark'): Promise<{ id: string; token: string }> {
  const r = await call(env, 'POST', '/api/register', { name });
  expect(r.status).toBe(201);
  return (await r.json()) as { id: string; token: string };
}

describe('registration and tokens', () => {
  it('registers a first name and hands back a signed token', async () => {
    const { env, store } = world();
    const me = await join(env);
    expect(store.players.get(me.id)?.name).toBe('Mark');
    expect(await readToken(env.secret, me.token, env.now())).toBe(me.id);
  });

  it('refuses names that are not first names', async () => {
    // A fresh server for each try, so the limit on registrations does not answer first.
    for (const name of ['', 'x'.repeat(21), '<script>', 'Mark99', 'a@b.c', 42]) expect((await call(world().env, 'POST', '/api/register', { name })).status, String(name)).toBe(400);
    expect((await call(world().env, 'POST', '/api/register', { name: 'Mark', admin: true })).status).toBe(400);
    expect((await call(world().env, 'POST', '/api/register', 'not json')).status).toBe(400);
    const { env, store } = world();
    expect((await call(env, 'POST', '/api/register', { name: " Mary-Jo O'Neil " })).status).toBe(201);
    expect([...store.players.values()][0]!.name).toBe("Mary-Jo O'Neil");
  });

  it('rejects a forged, altered or expired token', async () => {
    const { env, clock } = world();
    const me = await join(env);
    const [id, exp, sig] = me.token.split('.') as [string, string, string];
    expect(await readToken(env.secret, `${id}.${Number(exp) + 1}.${sig}`, env.now())).toBeUndefined();
    expect(await readToken(env.secret, `${'0'.repeat(32)}.${exp}.${sig}`, env.now())).toBeUndefined();
    expect(await readToken('another-secret', me.token, env.now())).toBeUndefined();
    expect(await readToken(env.secret, 'rubbish', env.now())).toBeUndefined();
    expect(await readToken(env.secret, await makeToken(env.secret, id, clock.t - 1), env.now())).toBeUndefined();
    clock.t += 181 * 86_400_000;
    expect(await readToken(env.secret, me.token, env.now())).toBeUndefined();
  });

  it('limits registrations from one address and logs the refusal', async () => {
    const { env, store, clock } = world();
    // A warband of ten in one house must all be able to sign in within the hour, each on two devices.
    expect(LIMITS.register.max).toBeGreaterThanOrEqual(20);
    expect(LIMITS.room.max).toBeGreaterThanOrEqual(40);
    for (let i = 0; i < LIMITS.register.max; i++) await join(env);
    const over = await call(env, 'POST', '/api/register', { name: 'Mark' });
    expect(over.status).toBe(429);
    expect(over.headers.get('Retry-After')).toBe('3600');
    expect(store.log.some((l) => l.action === 'limit.register' && !l.ok)).toBe(true);
    clock.t += 3_600_000;
    expect((await call(env, 'POST', '/api/register', { name: 'Mark' })).status).toBe(201);
  });
});

describe('scores', () => {
  const won = wonCode();

  it('needs a token', async () => {
    const { env, store } = world();
    expect((await call(env, 'POST', '/api/scores', { code: won.code })).status).toBe(401);
    expect((await call(env, 'POST', '/api/scores', { code: won.code }, 'a.b.c')).status).toBe(401);
    expect(store.scores).toHaveLength(0);
    expect(store.log.filter((l) => l.action === 'score' && !l.ok)).toHaveLength(2);
  });

  it('fights the battle again and stores the score the replay gives', async () => {
    const { env, store } = world();
    const me = await join(env);
    const r = await call(env, 'POST', '/api/scores', { code: won.code }, me.token);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, missionId: m1.id, difficulty: 'easy', total: won.total, best: true });
    expect(store.scores[0]).toMatchObject({ playerId: me.id, total: won.total, className: 'wizard', commander: 'Mark' });
    expect(store.log.some((l) => l.action === 'score' && l.ok && l.playerId === me.id)).toBe(true);
  });

  it('refuses a code whose claimed total the replay does not give', async () => {
    const { env, store } = world();
    const me = await join(env);
    const opened = unpack(won.code);
    if (!opened.ok) throw new Error('bad code');
    const lifted = pack({ ...(opened.payload as object), n: won.total + 100 });
    const r = await call(env, 'POST', '/api/scores', { code: lifted }, me.token);
    expect(r.status).toBe(422);
    const idle = await call(env, 'POST', '/api/scores', { code: pack({ ...(opened.payload as object), l: [] }) }, me.token);
    expect(idle.status).toBe(422);
    expect(store.scores).toHaveLength(0);
    expect(store.log.filter((l) => l.action === 'score' && !l.ok)).toHaveLength(2);
  });

  it('refuses what is not a score code, and oversized or malformed bodies', async () => {
    const { env } = world();
    const me = await join(env);
    expect((await call(env, 'POST', '/api/scores', { code: 'MGP1.notacode' }, me.token)).status).toBe(400);
    expect((await call(env, 'POST', '/api/scores', { code: pack({ k: 'd' }) }, me.token)).status).toBe(400);
    expect((await call(env, 'POST', '/api/scores', { code: pack({ k: 's' }) }, me.token)).status).toBe(422);
    expect((await call(env, 'POST', '/api/scores', { code: won.code, extra: 1 }, me.token)).status).toBe(400);
    expect((await call(env, 'POST', '/api/scores', { code: 'x'.repeat(80_000) }, me.token)).status).toBe(400);
    expect((await call(env, 'POST', '/api/scores', won.code, me.token, { 'Content-Type': 'text/plain' })).status).toBe(400);
  });

  it('takes one code once, whoever sends it', async () => {
    const { env } = world();
    const me = await join(env);
    const other = await join(env, 'Ety');
    expect((await call(env, 'POST', '/api/scores', { code: won.code }, me.token)).status).toBe(200);
    expect((await call(env, 'POST', '/api/scores', { code: won.code }, me.token)).status).toBe(409);
    expect((await call(env, 'POST', '/api/scores', { code: ` ${won.code}\n` }, other.token)).status).toBe(409);
  });

  it('limits submissions by player and logs it', async () => {
    const { env, store } = world();
    const me = await join(env);
    for (let i = 0; i < LIMITS.scoreByPlayer.max; i++) await call(env, 'POST', '/api/scores', { code: 'MGP1.x' }, me.token);
    expect((await call(env, 'POST', '/api/scores', { code: won.code }, me.token)).status).toBe(429);
    expect(store.scores).toHaveLength(0);
    expect(store.log.some((l) => l.action === 'limit.scoreByPlayer')).toBe(true);
  });
});

describe('the board', () => {
  it('lists the best scores for a mission, with first names only', async () => {
    const { env, store } = world();
    const me = await join(env);
    await call(env, 'POST', '/api/scores', { code: wonCode().code }, me.token);
    const r = await call(env, 'GET', `/api/board?mission=${m1.id}&difficulty=easy`);
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('public, max-age=60');
    const body = (await r.json()) as { rows: Record<string, unknown>[] };
    expect(body.rows).toHaveLength(1);
    expect(Object.keys(body.rows[0]!).sort()).toEqual(['className', 'commander', 'created', 'level', 'name', 'simulated', 'specialisation', 'total']);
    expect(body.rows[0]).toMatchObject({ name: 'Mark', className: 'wizard' });
    expect((await call(env, 'GET', '/api/board?mission=<x>')).status).toBe(400);
    expect((await call(env, 'GET', `/api/board?mission=${m1.id}&difficulty=brutal`)).status).toBe(400);
    expect(store.scores).toHaveLength(1);
  });

  it('a player can remove themselves and their scores', async () => {
    const { env, store } = world();
    const me = await join(env);
    await call(env, 'POST', '/api/scores', { code: wonCode().code }, me.token);
    expect((await call(env, 'DELETE', '/api/me')).status).toBe(401);
    expect((await call(env, 'DELETE', '/api/me', undefined, me.token)).status).toBe(200);
    expect(store.players.size).toBe(0);
    expect(store.scores).toHaveLength(0);
    // The token outlives the player but no longer opens anything.
    expect((await call(env, 'DELETE', '/api/me', undefined, me.token)).status).toBe(401);
  });
});

describe('the edges of the server', () => {
  it('answers browsers only from the listed site', async () => {
    const { env } = world();
    const good = await call(env, 'GET', '/api/health');
    expect(good.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(good.headers.get('X-Content-Type-Options')).toBe('nosniff');
    const bad = await call(env, 'GET', '/api/health', undefined, undefined, { Origin: 'https://elsewhere.example' });
    expect(bad.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const pre = await call(env, 'OPTIONS', '/api/scores');
    expect(pre.status).toBe(204);
    expect(pre.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    expect((await call(env, 'GET', '/api/nothing')).status).toBe(404);
    expect((await call(env, 'PUT', '/api/scores', {})).status).toBe(404);
  });

  it('never stores the address or a token in the audit log, and hides faults', async () => {
    const { env, store } = world();
    const me = await join(env);
    await call(env, 'POST', '/api/scores', { code: wonCode().code }, me.token);
    const dump = JSON.stringify(store.log);
    expect(dump).not.toContain('203.0.113.7');
    expect(dump).not.toContain(me.token);
    expect(dump).not.toContain('MGP1.');
    store.board = async () => {
      throw new Error('disk on fire: secret detail');
    };
    const r = await call(env, 'GET', `/api/board?mission=${m1.id}`);
    expect(r.status).toBe(500);
    expect(await r.text()).not.toContain('disk on fire');
    expect(store.log.some((l) => l.action === 'error')).toBe(true);
  });

  it('opens a live room only for a signed-in player from the listed site, with a well-formed code', async () => {
    const { env } = world();
    const me = await join(env);
    const ask = (path: string, origin = SITE): Promise<unknown> => admitToRoom(new Request(`https://api.example${path}`, { headers: { Origin: origin, Upgrade: 'websocket' } }), env);
    const ok = (await ask(`/api/room/ABCDEF?t=${me.token}`)) as { player: { id: string }; code: string };
    expect(ok.code).toBe('ABCDEF');
    expect(ok.player.id).toBe(me.id);
    expect(((await ask('/api/room/ABCDEF?t=nope')) as Response).status).toBe(401);
    expect(((await ask('/api/room/ABCDEF')) as Response).status).toBe(401);
    expect(((await ask(`/api/room/abc?t=${me.token}`)) as Response).status).toBe(400);
    expect(((await ask(`/api/room/ABCDEF?t=${me.token}`, 'https://elsewhere.example')) as Response).status).toBe(403);
  });

  it('a room passes on duel, co-op and warband codes and nothing else', () => {
    expect(relayable(pack({ k: 'd' }))).toBe(true);
    expect(relayable(pack({ k: 'c' }))).toBe(true);
    expect(relayable(pack({ k: 'w' }))).toBe(true);
    expect(relayable(pack({ k: 's' }))).toBe(false);
    expect(relayable('hello')).toBe(false);
    expect(relayable('MGP1.' + 'x'.repeat(70_000))).toBe(false);
    expect(relayable(42)).toBe(false);
  });

  it('a room has ten seats and keeps the newest code from each, dropping the oldest', () => {
    expect(ROOM_SEATS).toBe(10);
    const kept: [string, { at: number }][] = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'].map((x, i) => [`code:${x}`, { at: [5, 1, 9, 3, 7, 2, 8, 12, 4, 11, 6, 10][i]! }]);
    expect(keptToDrop(kept, ROOM_SEATS)).toEqual(['code:b', 'code:f']);
    expect(keptToDrop(kept.slice(0, 10), ROOM_SEATS)).toEqual([]);
  });

  it('a room seat may send a short burst, then is cut off, and has a ceiling in all', () => {
    let seat: Seat = { id: 'a'.repeat(32), sent: 0, windowStart: 0, inWindow: 0 };
    const t = 1_000_000;
    for (let i = 0; i < ROOM_BURST; i++) {
      const next = countMessage(seat, t + i);
      expect(typeof next).toBe('object');
      seat = next as Seat;
    }
    expect(countMessage(seat, t + 50)).toBe('Too fast.');
    // A new window opens once the old one has run out.
    const later = countMessage(seat, t + ROOM_BURST_MS);
    expect(later).toMatchObject({ sent: ROOM_BURST + 1, inWindow: 1 });
    expect(countMessage({ ...seat, sent: ROOM_MAX_MESSAGES }, t + ROOM_BURST_MS)).toBe('This room has passed all it will pass.');
  });
});
