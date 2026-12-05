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
