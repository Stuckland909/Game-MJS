import { describe, expect, it } from 'vitest';
import { planOrders } from '../../../src/game/core/ai';
import { createGame, replay, resolveTurn } from '../../../src/game/core/game';
import { key } from '../../../src/game/core/hex';
import type { GameEvent, GameState, Order } from '../../../src/game/core/types';
import { content, getMission } from '../../../src/game/config';

const mission = getMission('m1-laying-plans');
const DIFFS = ['easy', 'normal', 'hard'] as const;

function assertInvariants(before: GameState, after: GameState, events: GameEvent[]): void {
  const active = after.units.filter((u) => u.state === 'active');
  const hexes = active.map((u) => key(u.pos));
  expect(new Set(hexes).size).toBe(hexes.length);
  for (const u of before.units) {
    if (u.state !== 'active') continue;
    const now = after.units.find((x) => x.id === u.id);
    expect(now).toBeDefined();
    if (now && now.state !== 'active') {
      const explained = events.some((e) => (e.t === 'fall' || e.t === 'surrender') && e.unitId === u.id);
      expect(explained, `${u.id} vanished without a cause`).toBe(true);
    }
  }
}

describe('order resolution', () => {
  it('never puts two units in one hex and never loses a unit silently, across many bot battles', () => {
    for (const diff of DIFFS) {
      for (let seed = 1; seed <= 25; seed++) {
        let s = createGame(mission, content, diff, seed);
        while (s.outcome === 'ongoing') {
          const p = planOrders(content, s, 'player', 'hard');
          const e = planOrders(content, s, 'enemy', diff);
          const r = resolveTurn(content, s, p, e);
          assertInvariants(s, r.state, r.events);
          s = r.state;
        }
      }
    }
  });

  it('resolves two units racing for the same hex: the faster one takes it, the slower stops short', () => {
    const s = createGame(mission, content, 'easy', 7);
    const archer = s.units.find((u) => u.templateId === 'ethan')!;
    const guard = s.units.find((u) => u.templateId === 'justine')!;
    archer.pos = { q: 1, r: 5 };
    guard.pos = { q: 3, r: 5 };
    const target = { q: 2, r: 5 };
    const orders: Order[] = [
      { unitId: guard.id, path: [target] },
      { unitId: archer.id, path: [target] },
    ];
    const r = resolveTurn(content, s, orders, []);
    const a = r.state.units.find((u) => u.id === archer.id)!;
    const g = r.state.units.find((u) => u.id === guard.id)!;
    expect(key(a.pos)).toBe(key(target));
    expect(key(g.pos)).toBe(key({ q: 3, r: 5 }));
    expect(r.events.some((e) => e.t === 'blocked' && e.unitId === guard.id && e.reason === 'occupied')).toBe(true);
  });

  it('reports an attack whose target moved out of reach', () => {
    const s = createGame(mission, content, 'easy', 3);
    const hero = s.units.find((u) => u.isHero)!;
    const brigand = s.units.find((u) => u.side === 'enemy')!;
    hero.pos = { q: 0, r: 5 };
    brigand.pos = { q: 0, r: 2 };
    const r = resolveTurn(
      content,
      s,
      [{ unitId: hero.id, path: [], abilityId: 'arcane-bolt', targetId: brigand.id }],
      [{ unitId: brigand.id, path: [{ q: 1, r: 1 }] }],
    );
    // The hero is slower than nothing here: initiative 6 beats the brigand's 4, so the bolt lands first.
    expect(r.events.some((e) => e.t === 'ability' && e.unitId === hero.id)).toBe(true);
    const s2 = createGame(mission, content, 'easy', 3);
    const slinger = s2.units.find((u) => u.templateId === 'slinger')!;
    const guard = s2.units.find((u) => u.templateId === 'justine')!;
    guard.pos = { q: 2, r: 4 };
    slinger.pos = { q: 2, r: 3 };
    const r2 = resolveTurn(
      content,
      s2,
      [{ unitId: guard.id, path: [], abilityId: 'strike', targetId: slinger.id }],
      [{ unitId: slinger.id, path: [{ q: 2, r: 2 }, { q: 2, r: 1 }] }],
    );
    expect(r2.events.some((e) => e.t === 'out-of-range' && e.unitId === guard.id)).toBe(true);
  });

  it('lets a faster stun cancel a slower action', () => {
    const s = createGame(mission, content, 'easy', 5);
    const hero = s.units.find((u) => u.isHero)!;
    const brigand = s.units.find((u) => u.side === 'enemy')!;
    hero.pos = { q: 1, r: 5 };
    brigand.pos = { q: 1, r: 4 };
    const c = structuredClone(content);
    c.templates['wizard-apprentice']!.abilities.push({ id: 'zap', name: 'Zap', desc: '', target: 'enemy', range: 2, cooldown: 0, effects: [{ kind: 'stun', turns: 1 }] });
    const r = resolveTurn(c, s, [{ unitId: hero.id, path: [], abilityId: 'zap', targetId: brigand.id }], [
      { unitId: brigand.id, path: [], abilityId: 'hack', targetId: hero.id },
    ]);
    expect(r.events.some((e) => e.t === 'stunned' && e.unitId === brigand.id)).toBe(true);
    expect(r.events.some((e) => e.t === 'damage' && e.targetId === hero.id)).toBe(false);
  });

  it('replays a battle exactly from its seed and order log', () => {
    let s = createGame(mission, content, 'normal', 42);
    while (s.outcome === 'ongoing') {
      s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal'), planOrders(content, s, 'enemy', 'normal')).state;
    }
    const again = replay(mission, content, 'normal', 42, s.log);
    expect(again).toEqual(s);
  });

  it('makes a unit cut off from supply and surrounded surrender', () => {
    const s = createGame(mission, content, 'easy', 9);
    const slinger = s.units.find((u) => u.templateId === 'slinger')!;
    slinger.morale = 2;
    slinger.pos = { q: 2, r: 4 };
    const party = s.units.filter((u) => u.side === 'player');
    const ring = [{ q: 3, r: 4 }, { q: 1, r: 4 }, { q: 2, r: 3 }, { q: 2, r: 5 }];
    party.forEach((u, i) => (u.pos = ring[i]!));
    const r = resolveTurn(content, s, [], []);
    expect(r.events.some((e) => e.t === 'surrender' && e.unitId === slinger.id)).toBe(true);
  });
});
