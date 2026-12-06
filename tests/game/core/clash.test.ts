import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, suggestedParty } from '../../../src/game/core/character';
import { clashChoices, clashFoes, clashOrder, clashOrders, exchangeOf, heroOf, stillFacing, taunter } from '../../../src/game/core/clash';
import { exchangeLines } from '../../../src/game/ui/clash';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, replay, resolveTurn, type Content, type GameOptions } from '../../../src/game/core/game';
import { distance } from '../../../src/game/core/hex';
import type { GameEvent, GameState } from '../../../src/game/core/types';

const mission = missions[0]!;

function start(classId = 'warrior', seed = 21): { content: Content; opts: GameOptions; state: GameState } {
  const sheet = readyHero(gameData, classId, 4, 'Mark');
  const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet));
  return { content: built.content, opts: built.opts, state: createGame(mission, built.content, 'normal', seed, built.opts) };
}

/** Let the captains fight until an enemy is within the commander's reach. */
function untilFacing(classId = 'warrior', seed = 21): { content: Content; opts: GameOptions; state: GameState } {
  const g = start(classId, seed);
  let s = g.state;
  for (let i = 0; i < 12 && s.outcome === 'ongoing' && clashFoes(g.content, s).length === 0; i++) {
    s = resolveTurn(g.content, s, planOrders(g.content, s, 'player', 'normal', 1), planOrders(g.content, s, 'enemy', 'normal')).state;
  }
  return { ...g, state: s };
}

describe('the first-person clash', () => {
  it('is not offered while no enemy is within reach', () => {
    const { content: c, state } = start();
    expect(clashFoes(c, state)).toEqual([]);
  });

  it('offers the nearest enemy the commander can strike from where they stand', () => {
    const { content: c, state } = untilFacing();
    const hero = heroOf(state)!;
    const foes = clashFoes(c, state);
    expect(foes.length).toBeGreaterThan(0);
    expect(foes.every((f) => f.side === 'enemy' && f.state === 'active')).toBe(true);
    const gaps = foes.map((f) => distance(hero.pos, f.pos));
    expect(gaps).toEqual([...gaps].sort((a, b) => a - b));
    expect(stillFacing(c, state, foes[0]!.id)).toBe(true);
  });

  it('lists strikes on the foe and guards on the commander, and closes what cannot be used', () => {
    const { content: c, state } = untilFacing();
    const hero = heroOf(state)!;
    const foe = clashFoes(c, state)[0]!;
    const choices = clashChoices(c, state, hero, foe);
    expect(choices.some((x) => x.aim === 'strike' && x.open)).toBe(true);
    for (const x of choices) {
      expect(['enemy', 'self']).toContain(x.ability.target);
      expect(x.open).toBe(x.closed === undefined);
    }
    const waiting = { ...hero, cooldowns: Object.fromEntries(choices.map((x) => [x.ability.id, 2])) };
    expect(clashChoices(c, state, waiting, foe).every((x) => !x.open && x.closed === 'cooldown' && x.wait === 2)).toBe(true);
    const stunned = { ...hero, statuses: [{ kind: 'stun' as const, turns: 1 }] };
    expect(clashChoices(c, state, stunned as typeof hero, foe).every((x) => x.closed === 'stunned')).toBe(true);
  });

  it('turns a choice into an ordinary order with no movement', () => {
    const { content: c, state } = untilFacing();
    const hero = heroOf(state)!;
    const foe = clashFoes(c, state)[0]!;
    const choices = clashChoices(c, state, hero, foe);
    const strike = choices.find((x) => x.aim === 'strike' && x.open)!;
    expect(clashOrder(hero, foe, strike)).toEqual({ unitId: hero.id, path: [], abilityId: strike.ability.id, targetId: foe.id });
    const guard = choices.find((x) => x.aim === 'guard');
    if (guard) expect(clashOrder(hero, foe, { ...guard, open: true }).targetId).toBe(hero.id);
    expect(clashOrder(hero, foe)).toEqual({ unitId: hero.id, path: [] });
    expect(clashOrder(hero, foe, { ...strike, open: false, closed: 'cooldown' })).toEqual({ unitId: hero.id, path: [] });
  });

  it('keeps the orders the player gave and lets the captains order the rest', () => {
    const { content: c, state } = untilFacing();
    const hero = heroOf(state)!;
    const foe = clashFoes(c, state)[0]!;
    const mate = state.units.find((u) => u.side === 'player' && u.state === 'active' && !u.isHero)!;
    const given = { unitId: mate.id, path: [] };
    const heroOrder = clashOrder(hero, foe, clashChoices(c, state, hero, foe).find((x) => x.open));
    const orders = clashOrders(c, state, heroOrder, [given]);
    expect(orders.find((o) => o.unitId === hero.id)).toEqual(heroOrder);
    expect(orders.find((o) => o.unitId === mate.id)).toEqual(given);
    const mine = state.units.filter((u) => u.side === 'player' && u.state === 'active').length;
    expect(orders).toHaveLength(mine);
    expect(new Set(orders.map((o) => o.unitId)).size).toBe(orders.length);
  });

  it('an exchange is one ordinary turn: the strike lands and the log replays to the same battle', () => {
    const { content: c, opts, state } = untilFacing('warrior', 33);
    const hero = heroOf(state)!;
    const foe = clashFoes(c, state)[0]!;
    const strike = clashChoices(c, state, hero, foe).find((x) => x.aim === 'strike' && x.open)!;
    const orders = clashOrders(c, state, clashOrder(hero, foe, strike), []);
    const out = resolveTurn(c, state, orders, planOrders(c, state, 'enemy', 'normal'));
    const x = exchangeOf(out.events, hero.id, foe.id);
    expect(x.dealt > 0 || x.missed || x.heroFell).toBe(true);
    expect(out.state.turn).toBe(state.turn + 1);
    const again = replay(mission, c, 'normal', 33, out.state.log, opts);
    expect(again.units.map((u) => [u.id, u.hp, u.state])).toEqual(out.state.units.map((u) => [u.id, u.hp, u.state]));
  });

  it('reads an exchange out of the events', () => {
    const events: GameEvent[] = [
      { t: 'damage', sourceId: 'p0', targetId: 'e1', amount: 9, absorbed: 0, dtype: 'physical', flanked: false },
      { t: 'damage', sourceId: 'p0', targetId: 'e2', amount: 4, absorbed: 0, dtype: 'physical', flanked: false },
      { t: 'damage', sourceId: 'e1', targetId: 'p0', amount: 6, absorbed: 0, dtype: 'physical', flanked: false },
      { t: 'damage', sourceId: 'e3', targetId: 'p0', amount: 3, absorbed: 0, dtype: 'fire', flanked: false },
      { t: 'heal', sourceId: 'p1', targetId: 'p0', amount: 5 },
      { t: 'status', targetId: 'e1', kind: 'root', turns: 1 },
      { t: 'status', targetId: 'e1', kind: 'root', turns: 1 },
      { t: 'fall', unitId: 'e1', byId: 'p0' },
    ];
    expect(exchangeOf(events, 'p0', 'e1')).toEqual({ dealt: 9, taken: 6, takenElsewhere: 3, healed: 5, onFoe: ['root'], onHero: [], foeFell: true, foeYielded: false, heroFell: false, missed: false });
    expect(exchangeOf([{ t: 'out-of-range', unitId: 'p0', abilityId: 'slash', targetId: 'e1' }], 'p0', 'e1').missed).toBe(true);
    expect(exchangeOf([], 'p0', 'e1').dealt).toBe(0);
  });

  it('says so when a taunt pulls the strike onto another enemy', () => {
    const events: GameEvent[] = [
      { t: 'taunted', unitId: 'p0', byId: 'e3' },
      { t: 'damage', sourceId: 'p0', targetId: 'e3', amount: 10, absorbed: 0, dtype: 'arcane', flanked: true },
    ];
    const x = exchangeOf(events, 'p0', 'e1');
    expect(x.dealt).toBe(0);
    expect(x.pulled).toBe(10);
    expect(exchangeOf(events, 'p0', 'e3').pulled).toBeUndefined();
  });

  it('names the enemy a taunt pulled the strike onto', () => {
    const events: GameEvent[] = [
      { t: 'taunted', unitId: 'p0', byId: 'e3' },
      { t: 'damage', sourceId: 'p0', targetId: 'e3', amount: 10, absorbed: 0, dtype: 'arcane', flanked: false },
    ];
    expect(exchangeOf(events, 'p0', 'e1').pulledTo).toBe('e3');
  });

  it('says the foe had already fallen when allies finished it before the blow', () => {
    const events: GameEvent[] = [
      { t: 'fall', unitId: 'e1', byId: 'p1' },
      { t: 'target-gone', unitId: 'p0', abilityId: 'slash', targetId: 'e1' },
    ];
    const x = exchangeOf(events, 'p0', 'e1');
    expect(x.missed).toBe(true);
    expect(x.gone).toBe(true);
    expect(x.foeFell).toBe(true);
    // A strike that was merely out of reach is not called a fall.
    expect(exchangeOf([{ t: 'out-of-range', unitId: 'p0', abilityId: 'slash', targetId: 'e1' }], 'p0', 'e1').gone).toBeUndefined();
  });

  it('tells a pulled blow and a fallen foe in plain lines', () => {
    const base = exchangeOf([], 'p0', 'e1');
    expect(exchangeLines({ ...base, pulled: 10, pulledTo: 'e3', missed: false }, 'Brigand 1', 'Brigand 3')).toEqual(['A taunt pulled your blow onto Brigand 3 for 10.']);
    expect(exchangeLines({ ...base, missed: true, gone: true, foeFell: true }, 'Brigand 1')).toEqual(['Your blow did not land. Brigand 1 had already fallen.']);
    expect(exchangeLines({ ...base, missed: true }, 'Brigand 1')).toEqual(['Your blow did not land. Brigand 1 was out of reach.']);
  });

  it('faces the enemy whose taunt holds the commander first', () => {
    const { content: c, state } = untilFacing('wizard', 21);
    const hero = heroOf(state)!;
    const foes = clashFoes(c, state);
    const last = foes[foes.length - 1]!;
    const held = { ...state, units: state.units.map((u) => (u.id === hero.id ? { ...u, statuses: [...u.statuses, { kind: 'taunt' as const, turns: 1, sourceId: last.id }] } : u)) } as GameState;
    expect(taunter(held, heroOf(held)!)?.id).toBe(last.id);
    expect(clashFoes(c, held)[0]!.id).toBe(last.id);
  });

  it('ends when the battle does', () => {
    const { content: c, state } = untilFacing();
    expect(clashFoes(c, { ...state, outcome: 'victory' })).toEqual([]);
  });
});
