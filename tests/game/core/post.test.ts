import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, levelOf, suggestedParty } from '../../../src/game/core/character';
import { dispatchFor, isoWeek, weekId } from '../../../src/game/core/dispatch';
import { readyHero } from '../../../src/game/core/duel';
import { RULES_VERSION, createGame, resolveTurn } from '../../../src/game/core/game';
import { sameScore, weekBoard, type ScoreEntry } from '../../../src/game/core/hall';
import { confirmScore, encodeScore, kindOf, packOrders, unpack, unpackOrders, pack, type PostDeps } from '../../../src/game/core/post';
import { scoreBattle } from '../../../src/game/core/score';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const m1 = missions[0]!;

/** A battle the bot wins for the commander, recorded as the Hall of Commanders would record it. */
function wonEntry(week?: string): ScoreEntry {
  const sheet = readyHero(gameData, 'wizard', m1.level, 'Mark');
  const d = week ? dispatchFor(missions, week)! : undefined;
  const mission = d?.mission ?? m1;
  const hero = week ? readyHero(gameData, 'wizard', mission.level, 'Mark') : sheet;
  const party = suggestedParty(content, gameData, mission, hero);
  const built = buildBattle(content, gameData, mission, hero, party, week ? levelOf(hero) : undefined);
  for (let seed = 1; seed < 60; seed++) {
    const useSeed = d?.seed ?? seed * 7919;
    const difficulty = d?.difficulty ?? 'easy';
    let s = createGame(mission, built.content, difficulty, useSeed, built.opts);
    // A commander who is not the bot: salt 2 gives orders the simulation would not give.
    while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', week ? 1 : 2), planOrders(built.content, s, 'enemy', difficulty)).state;
    if (s.outcome !== 'victory') {
      if (d) throw new Error('lost');
      continue;
    }
    return {
      missionId: mission.id, difficulty, total: scoreBattle(mission, s).total, seed: useSeed, rulesVersion: RULES_VERSION, log: s.log,
      name: hero.name, race: hero.raceId, className: hero.classId, specialisation: hero.specId ?? null, level: levelOf(hero), sheet: hero, party,
      ...(week ? { week } : {}), date: '2026-12-05T10:00:00.000Z',
    };
  }
  throw new Error('no win found');
}

describe('orders in short form', () => {
  it('survive a round trip', () => {
    const orders = [
      { unitId: 'p1', path: [{ q: 1, r: 2 }, { q: 2, r: 2 }], abilityId: 'firebolt', targetId: 'e3' },
      { unitId: 'p2', path: [], abilityId: 'storm', targetHex: { q: 4, r: -1 } },
      { unitId: 'p3', path: [] },
    ];
    expect(unpackOrders(packOrders(orders))).toEqual(orders);
  });
});

describe('score codes', () => {
  const entry = wonEntry();
  const code = encodeScore(entry)!;

  it('a code holds a win that another device confirms by fighting it again', () => {
    expect(code.startsWith('MGP1.')).toBe(true);
    const u = unpack(`https://example.test/#p=${code}`);
    expect(u.ok).toBe(true);
    if (!u.ok) return;
    expect(kindOf(u.payload)).toBe('score');
    const check = confirmScore(deps, u.payload);
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.entry.total).toBe(entry.total);
    expect(check.entry.name).toBe('Mark');
    expect(check.entry.shared).toBe(true);
    expect(sameScore(check.entry, entry)).toBe(true);
  });

  it('a code stays short enough to send', () => {
    expect(code.length).toBeLessThan(4000);
  });

  it('refuses a score the replay does not reach', () => {
    const u = unpack(code);
    if (!u.ok) throw new Error('bad code');
    const lifted = confirmScore(deps, { ...(u.payload as object), n: entry.total + 50 });
    expect(lifted.ok).toBe(false);
    const idle = confirmScore(deps, { ...(u.payload as object), l: [] });
    expect(idle.ok).toBe(false);
    const edition = confirmScore(deps, { ...(u.payload as object), r: RULES_VERSION + 1 });
    expect(edition.ok).toBe(false);
  });

  it('refuses a commander who breaks the rules, and anything that is not a score', () => {
    const u = unpack(code);
    if (!u.ok) throw new Error('bad code');
    const p = u.payload as { sh: { stats: Record<string, number> } };
    const strong = confirmScore(deps, { ...p, sh: { ...p.sh, stats: { ...p.sh.stats, int: 40 } } });
    expect(strong.ok).toBe(false);
    expect(confirmScore(deps, { k: 's', junk: '<script>' }).ok).toBe(false);
    expect(unpack('hello').ok).toBe(false);
    expect(unpack('MGP1.%%%').ok).toBe(false);
    expect(kindOf(JSON.parse('{"k":"x"}'))).toBeUndefined();
    expect(unpack(pack({ k: 's' })).ok).toBe(true);
  });
});

describe('the Weekly Dispatch', () => {
  it('follows ISO weeks', () => {
    expect(isoWeek(new Date(2026, 11, 10))).toEqual({ year: 2026, week: 50 });
    expect(isoWeek(new Date(2027, 0, 1))).toEqual({ year: 2026, week: 53 });
    expect(isoWeek(new Date(2024, 11, 30))).toEqual({ year: 2025, week: 1 });
    expect(weekId(new Date(2026, 0, 5))).toBe('2026-W02');
  });

  it('gives every player the same field and seed for a week, and a new one the next week', () => {
    const a = dispatchFor(missions, '2026-W50')!;
    const b = dispatchFor(missions, '2026-W50')!;
    const c = dispatchFor(missions, '2026-W51')!;
    expect(a).toEqual(b);
    expect(c.seed).not.toBe(a.seed);
    expect(c.mission.id).not.toBe(a.mission.id);
    expect(a.difficulty).toBe('normal');
    expect(dispatchFor(missions, '2026-W99')).toBeUndefined();
    expect(dispatchFor(missions, 'nonsense')).toBeUndefined();
  });

  it('a dispatch score is confirmed against the week it names', () => {
    let entry: ScoreEntry | undefined;
    for (let w = 40; w <= 52 && !entry; w++) {
      try {
        entry = wonEntry(`2026-W${w}`);
      } catch {
        /* the bot lost that week: try the next */
      }
    }
    expect(entry).toBeDefined();
    const u = unpack(encodeScore(entry!)!);
    if (!u.ok) throw new Error('bad code');
    const check = confirmScore(deps, u.payload);
    expect(check.ok).toBe(true);
    if (check.ok) expect(check.entry.week).toBe(entry!.week);
    // The same orders under another week's name do not pass.
    expect(confirmScore(deps, { ...(u.payload as object), w: '2026-W39' }).ok).toBe(false);
  });

  it('keeps one best row per commander on the week board', () => {
    const base = wonEntry();
    const rows: ScoreEntry[] = [
      { ...base, week: '2026-W50', total: 500 },
      { ...base, week: '2026-W50', total: 700 },
      { ...base, week: '2026-W50', name: 'Matt', total: 600 },
      { ...base, week: '2026-W49', name: 'Jus', total: 900 },
      { ...base, total: 950 },
    ];
    expect(weekBoard(rows, '2026-W50').map((r) => [r.name, r.total])).toEqual([['Mark', 700], ['Matt', 600]]);
  });
});

import { duelMission } from '../../../src/game/config';
import { checkOutcome } from '../../../src/game/core/game';
import { coopSeat, postBattle, readPostGame, replayPost, stepPost, toSeat, type PostGame } from '../../../src/game/core/post';
import type { Order } from '../../../src/game/core/types';

/** What one device does with a code it receives: check it, rebuild the field, answer the sealed turn, lead the next. */
function takeTurn(code: string, plan: (b: NonNullable<ReturnType<typeof postBattle>>, s: ReturnType<typeof replayPost>['state'], seat: 0 | 1) => Order[]): { code: string; over: boolean; game: PostGame } {
  const u = unpack(code);
  if (!u.ok) throw new Error(u.error);
  const read = readPostGame(deps, u.payload);
  if (!read.ok) throw new Error(read.error);
  const g = read.game;
  const me: 0 | 1 = g.f === 0 ? 1 : 0;
  const b = postBattle(deps, duelMission, g)!;
  let state = replayPost(b, g).state;
  if (g.q && state.outcome === 'ongoing') {
    const mine = plan(b, state, me);
    const [first, second] = me === 0 ? [mine, unpackOrders(g.q)] : [unpackOrders(g.q), mine];
    state = stepPost(b, state, first, second).state;
    g.l.push([packOrders(first), packOrders(second)]);
  }
  delete g.q;
  if (state.outcome === 'ongoing') g.q = packOrders(plan(b, state, me));
  g.f = me;
  return { code: pack(g), over: state.outcome !== 'ongoing', game: g };
}

describe('a duel by post', () => {
  const mark = { name: 'Mark', sheet: readyHero(gameData, 'wizard', 10, 'Mark'), party: ['justine', 'ethan', 'kenny'] };
  const matt = { name: 'Matt', sheet: readyHero(gameData, 'warrior', 10, 'Matt'), party: ['becks', 'izzee', 'maren'] };
  const botPlan = (b: NonNullable<ReturnType<typeof postBattle>>, s: Parameters<typeof planOrders>[1], seat: 0 | 1): Order[] => planOrders(b.content, s, seat === 0 ? 'player' : 'enemy', 'normal', seat);

  it('goes back and forth by code until one commander falls, and both devices agree on the field', () => {
    const challenge: PostGame = { k: 'd', r: RULES_VERSION, s: 4242, pl: [toSeat(mark)], l: [], f: 0 };
    // The second player joins, then leads the first turn.
    const joined: PostGame = { ...challenge, pl: [toSeat(mark), toSeat(matt)], f: 1 };
    const b0 = postBattle(deps, duelMission, joined)!;
    expect(postBattle(deps, duelMission, challenge)).toBeUndefined();
    joined.q = packOrders(botPlan(b0, replayPost(b0, joined).state, 1));
    let code = pack(joined);
    let last: ReturnType<typeof takeTurn> | undefined;
    let longest = code.length;
    for (let i = 0; i < 40; i++) {
      last = takeTurn(code, botPlan);
      code = last.code;
      longest = Math.max(longest, code.length);
      if (last.over) break;
    }
    expect(last?.over).toBe(true);
    expect(longest).toBeLessThan(8000);
    // The device that receives the last code sees the same finished field.
    const u = unpack(code);
    if (!u.ok) throw new Error('bad code');
    const read = readPostGame(deps, u.payload);
    if (!read.ok) throw new Error(read.error);
    const end = replayPost(postBattle(deps, duelMission, read.game)!, read.game);
    expect(end.state.outcome).not.toBe('ongoing');
    expect(end.before).toBeDefined();
    expect(end.events?.some((e) => e.t === 'outcome')).toBe(true);
    expect(end.state.turn - 1).toBe(read.game.l.length);
  });

  it('refuses a code from another edition, a broken commander and a party that does not fit', () => {
    const g: PostGame = { k: 'd', r: RULES_VERSION, s: 1, pl: [toSeat(mark)], l: [], f: 0 };
    expect(readPostGame(deps, g).ok).toBe(true);
    expect(readPostGame(deps, { ...g, r: RULES_VERSION + 1 }).ok).toBe(false);
    expect(readPostGame(deps, { ...g, pl: [{ ...toSeat(mark), p: ['justine', 'justine', 'kenny'] }] }).ok).toBe(false);
    expect(readPostGame(deps, { ...g, pl: [{ ...toSeat(mark), p: ['justine', 'hero', 'kenny'] }] }).ok).toBe(false);
    expect(readPostGame(deps, { ...g, pl: [{ ...toSeat(mark), sh: { ...mark.sheet, stats: { ...mark.sheet.stats, int: 30 } } }] }).ok).toBe(false);
    expect(readPostGame(deps, { ...g, q: [] }).ok).toBe(false);
    expect(readPostGame(deps, { k: 'c', r: RULES_VERSION, s: 1, pl: [{ ...toSeat(mark), p: ['kenny'] }], l: [], f: 0, m: 'nowhere', d: 'easy' }).ok).toBe(false);
  });
});

describe('co-op by post', () => {
  const mark = { name: 'Mark', sheet: readyHero(gameData, 'wizard', m1.level, 'Mark'), party: ['kenny'] };
  const matt = { name: 'Matt', sheet: readyHero(gameData, 'warrior', m1.level, 'Matt'), party: ['becks'] };
  const game: PostGame = { k: 'c', r: RULES_VERSION, s: 99, m: m1.id, d: 'easy', pl: [toSeat(mark), toSeat(matt)], l: [], f: 1 };
  const b = postBattle(deps, duelMission, game)!;
  const start = replayPost(b, game).state;

  it('fields two commanders with one companion each against the mission', () => {
    const party = start.units.filter((u) => u.side === 'player' && !u.summonerId);
    expect(party.map((u) => u.name)).toEqual(['Mark', 'Kenny', 'Matt', 'Becks']);
    expect(party.filter((u) => u.isHero).length).toBe(2);
    expect(party.map((u) => coopSeat(start, u))).toEqual([0, 0, 1, 1]);
    expect(start.units.some((u) => u.side === 'enemy')).toBe(true);
  });

  it('each player commands only their own two units', () => {
    const all = planOrders(b.content, start, 'player', 'normal', 1);
    const moved = (s: typeof start, name: string): boolean => {
      const before = start.units.find((u) => u.name === name)!;
      const after = s.units.find((u) => u.name === name)!;
      return before.pos.q !== after.pos.q || before.pos.r !== after.pos.r;
    };
    // The first player sends orders for all four. Only Mark and Kenny obey.
    const one = stepPost(b, start, all, []).state;
    const two = stepPost(b, start, [], all).state;
    const movers = all.filter((o) => o.path.length > 0).map((o) => start.units.find((u) => u.id === o.unitId)!.name);
    for (const name of movers) {
      const seat = coopSeat(start, start.units.find((u) => u.name === name)!);
      expect(moved(one, name), `${name} under the first player`).toBe(seat === 0);
      expect(moved(two, name), `${name} under the second player`).toBe(seat === 1);
    }
    expect(movers.length).toBeGreaterThan(1);
  });

  it('the battle goes on while either commander stands', () => {
    const s = structuredClone(start);
    const [first, second] = s.units.filter((u) => u.isHero);
    first!.state = 'fallen';
    expect(checkOutcome(s).outcome).toBe('ongoing');
    second!.state = 'fallen';
    expect(checkOutcome(s)).toEqual({ outcome: 'defeat', reason: 'hero' });
  });

  it('plays through by code to an end', () => {
    const plan = (bb: NonNullable<ReturnType<typeof postBattle>>, s: Parameters<typeof planOrders>[1]): Order[] => planOrders(bb.content, s, 'player', 'normal', 1);
    const first: PostGame = { ...game, q: packOrders(plan(b, start)) };
    let code = pack(first);
    let over = false;
    for (let i = 0; i < 40 && !over; i++) {
      const t = takeTurn(code, plan);
      code = t.code;
      over = t.over;
    }
    expect(over).toBe(true);
  });
});
