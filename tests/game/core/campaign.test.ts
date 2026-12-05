import { describe, expect, it } from 'vitest';
import { bookOne, bookTwo, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, quickStartSheet } from '../../../src/game/core/character';
import { checkOutcome, createGame, resolveTurn } from '../../../src/game/core/game';
import { offsetToAxial, key } from '../../../src/game/core/hex';
import { objectiveMet, scoreBattle } from '../../../src/game/core/score';
import { TERRAIN, TERRAIN_CODES, type GameState } from '../../../src/game/core/types';
import quotes from '../../../src/game/config/quotes.json';

const start = (id: string, difficulty: 'easy' | 'normal' | 'hard' = 'easy'): { state: GameState; content: typeof content } => {
  const mission = missions.find((m) => m.id.startsWith(id))!;
  const b = buildBattle(content, gameData, mission, quickStartSheet('Mark'));
  return { state: createGame(mission, b.content, difficulty, 11, b.opts), content: b.content };
};

describe('the campaign', () => {
  it('has thirteen missions in order, one per chapter, each with a title, a quote and a place on the map', () => {
    expect(missions.map((m) => m.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    // The first book is the seven missions that end with the letter. The second holds the six remaining chapters.
    expect(bookOne.map((m) => m.chapter)).toEqual(['I', 'III', 'VI', 'VII', 'X', 'XIII', 'XI']);
    expect(bookTwo.map((m) => m.chapter)).toEqual(['II', 'IV', 'V', 'VIII', 'IX', 'XII']);
    expect(new Set(missions.map((m) => m.chapter)).size).toBe(13);
    expect(bookOne.map((m) => m.honour)).toEqual(['the Prepared', 'the Bloodless', 'the Keen-Eyed', 'the Swift', 'the Immovable', 'the Spymaster', 'the Undaunted']);
    expect(bookTwo.map((m) => m.honour)).toEqual(['the Decisive', 'the Unassailable', 'the Relentless', 'the Adaptable', 'the Pathfinder', 'the Firebrand']);
    expect(new Set(missions.map((m) => m.place)).size).toBe(13);
    for (const m of missions) {
      expect(m.quoteId && (quotes.quotes as Record<string, unknown>)[m.quoteId], m.id).toBeTruthy();
      expect(m.mapAt, m.id).toBeDefined();
      expect(m.place, m.id).toBeTruthy();
      expect(m.principle.length).toBeGreaterThan(20);
    }
    expect(missions.map((m) => m.level)).toEqual([1, 4, 7, 10, 13, 16, 19, 20, 20, 20, 20, 20, 20]);
  });

  it('places every unit and supply point on open ground, on the map, with no two on one hex', () => {
    for (const m of missions) {
      const seen = new Set<string>();
      const ground = (at: [number, number]): string => m.map[at[1]]?.[at[0]] ?? '';
      for (const row of m.map) expect(row.length, m.id).toBe(m.map[0]!.length);
      expect(m.map[0]!.length, m.id).toBeLessThanOrEqual(7);
      for (const u of [...m.party, ...m.enemies]) {
        const code = ground(u.at);
        expect(TERRAIN_CODES[code], `${m.id} ${u.templateId} at ${u.at}`).toBeDefined();
        expect(TERRAIN[TERRAIN_CODES[code]!].passable, `${m.id} ${u.templateId} at ${u.at}`).toBe(true);
        const k = key(offsetToAxial(u.at[0], u.at[1]));
        expect(seen.has(k), `${m.id} two units at ${u.at}`).toBe(false);
        seen.add(k);
        expect(content.templates[u.templateId], `${m.id} ${u.templateId}`).toBeDefined();
      }
      for (const s of m.supply) expect(TERRAIN[TERRAIN_CODES[ground(s.at)]!].passable, `${m.id} supply ${s.id}`).toBe(true);
      for (const o of m.objectives) if (o.target) expect(m.supply.some((s) => s.id === o.target), `${m.id} ${o.id}`).toBe(true);
    }
  });

  it('fields more enemies on harder settings and never fewer', () => {
    for (const m of missions) {
      const count = (d: 'easy' | 'normal' | 'hard'): number => createGame(m, content, d, 1, {}).units.filter((u) => u.side === 'enemy').length;
      expect(count('normal')).toBeGreaterThanOrEqual(count('easy'));
      expect(count('hard')).toBeGreaterThanOrEqual(count('normal'));
    }
  });

  it('mission 2 is won by ending a turn on the beacon, and rewards sparing the garrison', () => {
    const { state } = start('m2');
    const beacon = state.supply.find((s) => s.id === 'beacon')!;
    expect(checkOutcome(state).outcome).toBe('ongoing');
    beacon.owner = 'player';
    expect(checkOutcome(state)).toEqual({ outcome: 'victory', reason: 'capture' });
    const won: GameState = { ...state, outcome: 'victory', turn: 6 };
    expect(objectiveMet(won, 'spare')).toBe(true);
    const bloody: GameState = { ...won, stats: { ...won.stats, enemyFallen: 4 } };
    expect(objectiveMet(bloody, 'spare')).toBe(false);
    const m2 = missions[1]!;
    expect(scoreBattle(m2, won).art).toBeGreaterThan(scoreBattle(m2, bloody).art);
  });

  it('mission 4 needs the hill held for three turn ends in a row', () => {
    const { state, content: c } = start('m4');
    const hill = state.supply.find((s) => s.id === 'signal-hill')!;
    // Put a player unit on the hill and clear the field so nothing moves it.
    const hero = state.units.find((u) => u.isHero)!;
    hero.pos = hill.pos;
    for (const u of state.units) if (u.side === 'enemy') u.state = 'fallen';
    let s = state;
    for (let i = 0; i < 2; i++) {
      s = resolveTurn(c, s, [], []).state;
      expect(s.outcome).toBe('ongoing');
    }
    s = resolveTurn(c, s, [], []).state;
    expect(s.outcome).toBe('victory');
    expect(s.holds['signal-hill']).toBe(3);
  });

  it('a hold is broken when the hill changes hands', () => {
    const { state, content: c } = start('m4');
    const hill = state.supply.find((s) => s.id === 'signal-hill')!;
    const hero = state.units.find((u) => u.isHero)!;
    const foe = state.units.find((u) => u.side === 'enemy')!;
    hero.pos = hill.pos;
    let s = resolveTurn(c, state, [], []).state;
    expect(s.holds['signal-hill']).toBe(1);
    // The hero steps away and an enemy stands on the hill.
    s.units.find((u) => u.isHero)!.pos = state.units.find((u) => u.id !== hero.id && u.side === 'player')!.pos;
    s.units.find((u) => u.id !== hero.id && u.side === 'player')!.state = 'fallen';
    s.units.find((u) => u.id === foe.id)!.pos = hill.pos;
    s = resolveTurn(c, s, [], []).state;
    expect(s.holds['signal-hill']).toBe(0);
  });

  it('mission 5 is won by lasting eight turns', () => {
    const { state, content: c } = start('m5');
    // Nobody fights: the party only has to be standing when turn 8 ends.
    for (const u of state.units) if (u.side === 'enemy') u.pos = { ...u.pos };
    let s: GameState = { ...state, units: state.units.map((u) => (u.side === 'enemy' ? { ...u, statuses: [{ kind: 'stun', turns: 99 }] } : u)) as GameState['units'] };
    for (let t = 1; t <= 7; t++) {
      s = resolveTurn(c, s, [], []).state;
      expect(s.outcome, `turn ${t}`).toBe('ongoing');
    }
    s = resolveTurn(c, s, [], []).state;
    expect(s.outcome).toBe('victory');
  });

  it('mission 6 carries three spy tokens, and the enemy plan does not depend on the player orders', () => {
    const m6 = missions[5]!;
    expect(m6.spyTokens).toBe(3);
    const { state, content: c } = start('m6', 'hard');
    // A spy reads the plan before the player seals. The plan must be the same whatever the player then does.
    const read = planOrders(c, state, 'enemy', 'hard');
    const again = planOrders(c, state, 'enemy', 'hard');
    expect(again).toEqual(read);
    const after = resolveTurn(c, state, planOrders(c, state, 'player', 'normal', 1), read).state;
    expect(after.log[0]?.enemy.length).toBe(read.length);
  });

  it('counts concentrated attacks and turns spent on protective ground', () => {
    const { state, content: c } = start('m1');
    const s0: GameState = structuredClone(state);
    const foe = s0.units.find((u) => u.side === 'enemy')!;
    const [a, b] = s0.units.filter((u) => u.side === 'player');
    // Stand two attackers beside one enemy and have both strike it.
    foe.hp = foe.maxHp = 500;
    const next = (q: number, r: number) => ({ q: foe.pos.q + q, r: foe.pos.r + r });
    a!.pos = next(1, 0);
    b!.pos = next(-1, 0);
    for (const u of s0.units) if (u.side === 'enemy' && u.id !== foe.id) u.state = 'fallen';
    const attack = (u: typeof foe): { unitId: string; path: never[]; abilityId: string; targetId: string } => ({ unitId: u.id, path: [], abilityId: c.templates[u.templateId]!.abilities[0]!.id, targetId: foe.id });
    const s1 = resolveTurn(c, s0, [attack(a!), attack(b!)], []).state;
    expect(s1.stats.attacksLanded).toBe(2);
    expect(s1.stats.focusedAttacks).toBe(1);
    expect(s1.stats.unitTurns).toBeGreaterThan(0);
    expect(s1.stats.coverTurns).toBeLessThanOrEqual(s1.stats.unitTurns);
  });
});
