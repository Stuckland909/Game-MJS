import { describe, expect, it } from 'vitest';
import { handleApi, LIMITS, VISITS_KEY_MIN, type ApiEnv } from '../../server/src/api';
import { MemoryStore } from '../../server/src/memory';
import { chronicler, content, gameData, missions } from '../../src/game/config';
import type { PostDeps } from '../../src/game/core/post';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const SITE = 'https://game.example';
const KEY = 'a-long-visits-key-for-matt';

function world(key: string | null = KEY): { env: ApiEnv; store: MemoryStore; clock: { t: number } } {
  const store = new MemoryStore();
  const clock = { t: Date.UTC(2026, 11, 14, 18) };
  return { store, clock, env: { store, secret: 'test-secret-of-at-least-32-characters', origins: [SITE], addr: '203.0.113.7', now: () => clock.t, deps, ...(key === null ? {} : { visitsKey: key }) } };
}

const send = (env: ApiEnv, body: unknown, origin: string | null = SITE): Promise<Response> =>
  handleApi(new Request('https://api.example/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(body) }), env);
const read = (env: ApiEnv, key?: string): Promise<Response> =>
  handleApi(new Request('https://api.example/api/visits', { headers: { Origin: SITE, ...(key ? { Authorization: `Bearer ${key}` } : {}) } }), env);

const line = { d: 'abc123def456', k: 'battle', n: 'Mark', m: 'm1-laying-plans', o: 'campaign', l: 3 };

describe('the visit log', () => {
  it('keeps a line from the game: the device number, the name, the battle, and no address', async () => {
    const { env, store } = world();
    expect((await send(env, line)).status).toBe(200);
    expect((await send(env, { d: 'abc123def456', k: 'open' })).status).toBe(200);
    expect(store.visitLog).toEqual([
      { at: Date.UTC(2026, 11, 14, 18), device: 'abc123def456', kind: 'battle', name: 'Mark', mission: 'm1-laying-plans', mode: 'campaign', level: 3 },
      { at: Date.UTC(2026, 11, 14, 18), device: 'abc123def456', kind: 'open', name: '', mission: '', mode: '', level: 0 },
    ]);
    expect(JSON.stringify(store.visitLog)).not.toContain('203.0.113.7');
  });

  it('takes lines only from the game, and only lines the game sends', async () => {
    const { env, store } = world();
    expect((await send(env, line, 'https://elsewhere.example')).status).toBe(403);
    expect((await send(env, line, null)).status).toBe(403);
    for (const bad of [
      { ...line, d: 'short' },
      { ...line, k: 'stole' },
      { ...line, n: 'Mark Surname-That-Runs-Far-Too-Long' },
      { ...line, n: '<b>Mark</b>' },
      { ...line, m: '../etc' },
      { ...line, l: 99 },
      { ...line, extra: 1 },
    ])
      expect((await send(env, bad)).status).toBe(400);
    expect(store.visitLog).toHaveLength(0);
  });

  it('stops a flood from one address', async () => {
    const { env, store } = world();
    for (let i = 0; i < LIMITS.visit.max; i++) await send(env, line);
    expect((await send(env, line)).status).toBe(429);
    expect(store.visitLog).toHaveLength(LIMITS.visit.max);
  });

  it('opens only with the key, newest line first', async () => {
    const { env, clock } = world();
    await send(env, { ...line, k: 'open' });
    clock.t += 60_000;
    await send(env, { ...line, k: 'won' });
    expect((await read(env)).status).toBe(401);
    expect((await read(env, 'not-the-key-at-all-sorry')).status).toBe(401);
    const r = await read(env, KEY);
    expect(r.status).toBe(200);
    const body = (await r.json()) as { rows: { kind: string }[] };
    expect(body.rows.map((x) => x.kind)).toEqual(['won', 'open']);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });

  it('stays shut while no key, or a short one, is set on the server', async () => {
    for (const key of [null, '', 'x'.repeat(VISITS_KEY_MIN - 1)]) {
      const { env } = world(key);
      const r = await read(env, key || 'anything');
      expect(r.status).toBe(503);
    }
  });

  it('slows anyone guessing the key', async () => {
    const { env } = world();
    for (let i = 0; i < LIMITS.visits.max; i++) await read(env, 'a-wrong-guess-at-the-key');
    expect((await read(env, KEY)).status).toBe(429);
  });
});
