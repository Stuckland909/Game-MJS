/**
 * A smoke test against a running server: `npm run dev` in server/, then from the repository root
 * `npx vite-node server/smoke.ts [http://localhost:8787] [http://localhost:5173]`.
 * It registers four players, sends a real win, a doctored win and a repeat, reads the board,
 * passes a duel code through a live room, and runs a four-seat warband room. It exits with 1 on the first failure.
 */
import { chronicler, content, gameData, missions } from '../src/game/config';
import { planOrders } from '../src/game/core/ai';
import { buildBattle, levelOf, suggestedParty } from '../src/game/core/character';
import { readyHero } from '../src/game/core/duel';
import { RULES_VERSION, createGame, resolveTurn } from '../src/game/core/game';
import { encodeScore, pack, unpack } from '../src/game/core/post';
import { scoreBattle } from '../src/game/core/score';

void chronicler;
const API = process.argv[2] ?? 'http://localhost:8787';
const SITE = process.argv[3] ?? 'http://localhost:5173';
let failed = 0;
const check = (name: string, ok: boolean, extra = ''): void => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? `  ${extra}` : ''}`);
  if (!ok) failed++;
};
const call = async (method: string, path: string, body?: unknown, token?: string, origin = SITE): Promise<{ status: number; json: Record<string, unknown>; headers: Headers }> => {
  const r = await fetch(API + path, { method, headers: { Origin: origin, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Record<string, unknown>, headers: r.headers };
};

function wonCode(): { code: string; total: number } {
  const m = missions[0]!;
  const hero = readyHero(gameData, 'wizard', m.level, 'Mark');
  const party = suggestedParty(content, gameData, m, hero);
  const built = buildBattle(content, gameData, m, hero, party);
  // A different seed range each run, so a repeat of this script still sends a fresh code.
  const from = 1 + (Math.floor(Date.now() / 1000) % 50_000);
  for (let seed = from; seed < from + 80; seed++) {
    let s = createGame(m, built.content, 'easy', seed * 7919, built.opts);
    while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 2), planOrders(built.content, s, 'enemy', 'easy')).state;
    if (s.outcome !== 'victory') continue;
    const total = scoreBattle(m, s).total;
    const code = encodeScore({ missionId: m.id, difficulty: 'easy', total, seed: seed * 7919, rulesVersion: RULES_VERSION, log: s.log, name: hero.name, race: hero.raceId, className: hero.classId, specialisation: hero.specId ?? null, level: levelOf(hero), sheet: hero, party, date: new Date().toISOString() })!;
    return { code, total };
  }
  throw new Error('no win found');
}

const socket = (path: string): Promise<{ ws: WebSocket; got: string[] }> =>
  new Promise((resolve, reject) => {
    // Node's WebSocket sends no Origin of its own. A browser does, and the server insists on it.
    const ws = new (WebSocket as unknown as new (url: string, opts: { headers: Record<string, string> }) => WebSocket)(API.replace(/^http/, 'ws') + path, { headers: { Origin: SITE } });
    const got: string[] = [];
    ws.addEventListener('message', (e) => got.push(String(e.data)));
    ws.addEventListener('open', () => resolve({ ws, got }));
    ws.addEventListener('error', () => reject(new Error(`socket refused: ${path.split('?')[0]}`)));
  });
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
/** Wait for something to arrive, for 8 seconds at most. A fixed pause fails on a slow line. */
const until = async (ok: () => boolean, ms = 8000): Promise<void> => {
  const end = Date.now() + ms;
  while (!ok() && Date.now() < end) await wait(50);
};

const health = await call('GET', '/api/health');
check('health', health.status === 200 && health.json.rules === RULES_VERSION);
check('CORS names only the game site', health.headers.get('access-control-allow-origin') === SITE && (await call('GET', '/api/health', undefined, undefined, 'https://elsewhere.example')).headers.get('access-control-allow-origin') === null);

const a = await call('POST', '/api/register', { name: 'Mark' });
const b = await call('POST', '/api/register', { name: 'Ety' });
check('register two players', a.status === 201 && b.status === 201);
check('a bad name is refused', (await call('POST', '/api/register', { name: '<b>x</b>' })).status === 400);
const ta = String(a.json.token);
const tb = String(b.json.token);

const won = wonCode();
check('a score needs a token', (await call('POST', '/api/scores', { code: won.code })).status === 401);
const opened = unpack(won.code);
const lifted = opened.ok ? pack({ ...(opened.payload as object), n: won.total + 100 }) : '';
check('a doctored score is refused after the replay', (await call('POST', '/api/scores', { code: lifted }, ta)).status === 422);
const t0 = Date.now();
const sent = await call('POST', '/api/scores', { code: won.code }, ta);
check('a real win is replayed and stored', sent.status === 200 && sent.json.total === won.total && sent.json.best === true, `${Date.now() - t0} ms`);
check('the same code is not taken twice', (await call('POST', '/api/scores', { code: won.code }, tb)).status === 409);

const board = await call('GET', `/api/board?mission=${missions[0]!.id}&difficulty=easy`);
const rows = (board.json.rows ?? []) as { name: string; total: number }[];
check('the board lists the win', board.status === 200 && rows.some((r) => r.name === 'Mark' && r.total === won.total));
check('a bad board query is refused', (await call('GET', '/api/board?mission=%3Cx%3E')).status === 400);

const room = 'SMK' + String(Math.floor(Math.random() * 900) + 100).replace(/[01]/g, '7');
try {
  await socket(`/api/room/${room}?t=nope`);
  check('a room refuses a bad token', false);
} catch {
  check('a room refuses a bad token', true);
}
const one = await socket(`/api/room/${room}?t=${ta}`);
const duel = pack({ k: 'd', note: 'smoke' });
one.ws.send(duel);
await wait(700);
const two = await socket(`/api/room/${room}?t=${tb}`);
const seats = (n: number): string => JSON.stringify({ t: 'seats', n });
await until(() => two.got.includes(duel) && one.got.includes(seats(2)));
check('a late joiner gets the newest code', two.got.includes(duel));
check('both seats are counted', one.got.some((m) => m === JSON.stringify({ t: 'seats', n: 2 })));
const reply = pack({ k: 'd', note: 'reply' });
two.ws.send(reply);
await until(() => one.got.includes(reply));
check('a code passes to the other seat at once', one.got.includes(reply));
let closed = false;
two.ws.addEventListener('close', () => (closed = true));
two.ws.send('not a code');
await until(() => closed);
await wait(300);
check('anything else closes the socket', closed && !one.got.includes('not a code'));
one.ws.close();

// A warband room with four of its six seats taken. The room keeps the newest code from each seat, so a late joiner here gets three.
const c = await call('POST', '/api/register', { name: 'Kenny' });
const d = await call('POST', '/api/register', { name: 'Jus' });
check('register two more players', c.status === 201 && d.status === 201);
const tc = String(c.json.token);
const td = String(d.json.token);
const band = 'SMW' + String(Math.floor(Math.random() * 900) + 100).replace(/[01]/g, '7');
const w = (note: string): string => pack({ k: 'w', note });
const s1 = await socket(`/api/room/${band}?t=${ta}`);
const s2 = await socket(`/api/room/${band}?t=${tb}`);
const s3 = await socket(`/api/room/${band}?t=${tc}`);
s1.ws.send(w('one'));
s2.ws.send(w('two'));
s3.ws.send(w('three'));
await until(() => s1.got.includes(w('two')) && s1.got.includes(w('three')) && s2.got.includes(w('one')) && s2.got.includes(w('three')) && s3.got.includes(w('one')) && s3.got.includes(w('two')));
// A short pause: the room stores a code a moment after it passes it on.
await wait(500);
const s4 = await socket(`/api/room/${band}?t=${td}`);
await until(() => s1.got.includes(seats(4)) && [w('one'), w('two'), w('three')].every((x) => s4.got.includes(x)));
check('a fourth seat is counted', s1.got.some((m) => m === JSON.stringify({ t: 'seats', n: 4 })));
check('a warband code passes to every other seat', s1.got.includes(w('two')) && s1.got.includes(w('three')) && s2.got.includes(w('one')) && s3.got.includes(w('two')) && !s1.got.includes(w('one')));
check('a late fourth seat gets the three newest codes', [w('one'), w('two'), w('three')].every((x) => s4.got.includes(x)));
s4.ws.send(w('four'));
await until(() => [s1, s2, s3].every((x) => x.got.includes(w('four'))));
check('and its own code reaches the other three', [s1, s2, s3].every((x) => x.got.includes(w('four'))));
for (const x of [s1, s2, s3, s4]) x.ws.close();

const gone = await call('DELETE', '/api/me', undefined, ta);
const after = await call('GET', `/api/board?mission=${missions[0]!.id}&difficulty=easy`);
check('a player can remove themselves and their scores', gone.status === 200 && !((after.json.rows ?? []) as { total: number; name: string }[]).some((r) => r.name === 'Mark' && r.total === won.total));
await call('DELETE', '/api/me', undefined, tb);
await call('DELETE', '/api/me', undefined, tc);
await call('DELETE', '/api/me', undefined, td);

console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
