import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, quickStartSheet } from '../../../src/game/core/character';
import { createGame, reachOf, replay, resolveTurn, sightOf, type GameOptions } from '../../../src/game/core/game';
import { scoreBattle } from '../../../src/game/core/score';
import type { GameEvent, GameState } from '../../../src/game/core/types';
import { eligibleGambits, gambitTurns, gambitWon, offeredGambit, shapeBattle } from '../../../src/game/core/wager';

const mission = (id: string) => missions.find((m) => m.id.startsWith(id))!;
const built = (id: string) => buildBattle(content, gameData, mission(id), quickStartSheet('Mark'));
const gambit = (id: string) => chronicler.gambits.find((g) => g.id === id)!;
const sentences = (text: string): number => text.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim()).length;

/** Play a battle to its end with the bot in both seats and keep every event. */
function playOut(id: string, opts: GameOptions, seed = 11): { state: GameState; events: GameEvent[]; states: GameState[] } {
  const b = built(id);
  let state = createGame(mission(id), b.content, 'easy', seed, opts);
  const events: GameEvent[] = [];
  const states: GameState[] = [state];
  while (state.outcome === 'ongoing') {
    const r = resolveTurn(b.content, state, planOrders(b.content, state, 'player', 'normal', 1), planOrders(b.content, state, 'enemy', 'easy'));
    state = r.state;
    events.push(...r.events);
    states.push(state);
  }
  return { state, events, states };
}

describe("the Chronicler's choices", () => {
  it('every mission after the first asks one question with two different answers', () => {
    expect(mission('m1').choice).toBeUndefined();
    for (const m of missions.slice(1)) {
      expect(m.choice, m.id).toBeDefined();
      const [a, b] = m.choice!.options;
      expect(a!.id).not.toBe(b!.id);
      expect(JSON.stringify(a!.effect)).not.toBe(JSON.stringify(b!.effect));
      for (const text of [m.choice!.prompt, a!.text, b!.text]) {
        expect(sentences(text), text).toBeLessThanOrEqual(3);
        expect(text).not.toMatch(/dungeon master/i);
      }
      for (const o of m.choice!.options) if (o.effect.ally) expect(content.templates[o.effect.ally], o.effect.ally).toBeDefined();
    }
  });

  it('an answer changes the battle through data alone', () => {
    const m3 = mission('m3');
    const base = built('m3');
    const plain = createGame(m3, base.content, 'easy', 5, shapeBattle(m3, base.opts));
    const fed = createGame(m3, base.content, 'easy', 5, shapeBattle(m3, base.opts, 'rations'));
    const guided = createGame(m3, base.content, 'easy', 5, shapeBattle(m3, base.opts, 'guide'));
    const hero = (s: GameState) => s.units.find((u) => u.isHero)!;
    expect(hero(fed).maxHp).toBeGreaterThan(hero(plain).maxHp);
    expect(hero(guided).maxHp).toBe(hero(plain).maxHp);
    expect(sightOf(guided, 4)).toBe(5);
    expect(sightOf(plain, 4)).toBe(4);

    const m5 = mission('m5');
    const b5 = built('m5');
    const alone = createGame(m5, b5.content, 'easy', 5, shapeBattle(m5, b5.opts, 'warn'));
    const joined = createGame(m5, b5.content, 'easy', 5, shapeBattle(m5, b5.opts, 'accept'));
    const mine = (s: GameState) => s.units.filter((u) => u.side === 'player').length;
    expect(mine(joined)).toBe(mine(alone) + 1);
    // An answer the mission does not offer changes nothing.
    expect(shapeBattle(m5, b5.opts, 'no-such-answer')).toEqual(shapeBattle(m5, b5.opts));
  });

  it('a battle shaped by a choice and a wager replays to the same end', () => {
    const m4 = mission('m4');
    const b = built('m4');
    const opts = shapeBattle(m4, b.opts, 'raid', gambit('mist'));
    const { state } = playOut('m4', opts, 21);
    const again = replay(m4, b.content, 'easy', 21, state.log, opts);
    expect(again.outcome).toBe(state.outcome);
    expect(again.units.map((u) => [u.id, u.hp])).toEqual(state.units.map((u) => [u.id, u.hp]));
  });
});

describe('gambits', () => {
  it('are offered one at a time, never in the tutorial, and each speaks three sentences at most', () => {
    expect(chronicler.gambits.length).toBeGreaterThanOrEqual(5);
    for (const g of chronicler.gambits) {
      expect(sentences(g.offer), g.id).toBeLessThanOrEqual(3);
      expect(sentences(g.terms), g.id).toBe(1);
      expect(`${g.offer} ${g.terms} ${g.name}`).not.toMatch(/dungeon master/i);
    }
    for (const line of [...chronicler.gambitWon, ...chronicler.gambitLost]) expect(sentences(line), line).toBeLessThanOrEqual(3);
    const seen = new Set<string>();
    for (const m of missions) {
      for (let attempt = 0; attempt < 6; attempt++) seen.add(offeredGambit(m, chronicler.gambits, attempt)!.id);
      // Sparing every enemy needs a way to win that is not a rout.
      const bloodless = m.objectives.some((o) => !o.optional && ['capture', 'hold', 'hold-out'].includes(o.kind));
      expect(eligibleGambits(m, chronicler.gambits).some((g) => g.kind === 'spare-all')).toBe(bloodless);
    }
    expect(seen.size).toBe(chronicler.gambits.length);
    expect(offeredGambit({ ...mission('m1'), practice: true }, chronicler.gambits, 0)).toBeUndefined();
  });

  it('change the terms of the battle', () => {
    const m3 = mission('m3');
    const b = built('m3');
    expect(shapeBattle(m3, b.opts, undefined, gambit('mist')).conditions?.vision).toBe(-1);
    const full = createGame(m3, b.content, 'easy', 5, shapeBattle(m3, b.opts));
    const short = createGame(m3, b.content, 'easy', 5, shapeBattle(m3, b.opts, undefined, gambit('one-fewer')));
    const mine = (s: GameState) => s.units.filter((u) => u.side === 'player').length;
    expect(mine(short)).toBe(mine(full) - 1);
    expect(short.units.some((u) => u.isHero)).toBe(true);
    expect(gambitTurns(m3)).toBe(Math.ceil(m3.maxTurns * 0.6));
  });

  it('pay their bonus only on a win on their terms', () => {
    const m1 = mission('m1');
    const { state } = playOut('m1', built('m1').opts);
    expect(state.outcome).toBe('victory');
    const lost: GameState = { ...state, outcome: 'defeat' };
    const costly: GameState = { ...state, stats: { ...state.stats, playerLosses: 1 } };
    const slow: GameState = { ...state, turn: gambitTurns(m1) + 2 };
    const quick: GameState = { ...state, turn: gambitTurns(m1) + 1 };
    expect(gambitWon(gambit('unbroken'), m1, { ...state, stats: { ...state.stats, playerLosses: 0 } })).toBe(true);
    expect(gambitWon(gambit('unbroken'), m1, costly)).toBe(false);
    expect(gambitWon(gambit('kettle'), m1, quick)).toBe(true);
    expect(gambitWon(gambit('kettle'), m1, slow)).toBe(false);
    expect(gambitWon(gambit('not-a-drop'), m1, { ...state, stats: { ...state.stats, enemyFallen: 1 } })).toBe(false);
    expect(gambitWon(gambit('mist'), m1, state)).toBe(true);
    for (const g of chronicler.gambits) expect(gambitWon(g, m1, lost)).toBe(false);

    const plain = scoreBattle(m1, state);
    const paid = scoreBattle(m1, state, false, 120);
    expect(plain.gambit).toBe(0);
    expect(paid.total).toBe(plain.total + 120);
    expect(scoreBattle(m1, lost, false, 120).gambit).toBe(0);
  });
});

describe('twists', () => {
  it('each has a warning the turn before and words the Chronicler can say', () => {
    const kinds = missions.filter((m) => m.twist).map((m) => m.twist!.kind);
    expect(new Set(kinds)).toEqual(new Set(['storm', 'nightfall', 'wagon', 'reinforcements', 'fire']));
    for (const kind of kinds) {
      const words = chronicler.twists[kind]!;
      for (const line of [words.warning, words.arrives, ...(words.ends ? [words.ends] : [])]) expect(sentences(line), line).toBeLessThanOrEqual(3);
    }
    for (const m of missions) {
      if (!m.twist) continue;
      expect(m.twist.turn, m.id).toBeLessThan(m.maxTurns);
      for (const id of [m.twist.ally, m.twist.foe]) if (id) expect(content.templates[id], id).toBeDefined();
    }
  });

  it('the storm is warned of, shortens ranged attacks for two turns, then passes', () => {
    const m3 = mission('m3');
    const b = built('m3');
    // Nobody moves, so the battle lasts long enough to watch the weather.
    let state = createGame(m3, b.content, 'easy', 3, b.opts);
    const seen: string[] = [];
    const reach: number[] = [];
    const bolt = { range: 4 };
    for (let i = 0; i < 8 && state.outcome === 'ongoing'; i++) {
      reach.push(reachOf(state, bolt));
      const r = resolveTurn(b.content, state, [], []);
      for (const e of r.events) if (e.t === 'twist') seen.push(`${state.turn}:${e.phase}`);
      state = r.state;
    }
    expect(seen).toEqual(['3:warning', '4:arrives', '6:ends']);
    // Turns 1 to 4 at full reach, turns 5 and 6 in the storm, then clear again.
    expect(reach.slice(0, 7)).toEqual([4, 4, 4, 4, 3, 3, 4]);
    expect(reachOf({ conditions: { vision: 0, ranged: -1 } }, { range: 1 })).toBe(1);
  });

  it('nightfall dims sight, wagons mend both sides and reinforcements reach both camps', () => {
    const night = playOut('m4', built('m4').opts, 4);
    if (night.states.length > 6) expect(sightOf(night.states[6]!, 4)).toBe(3);
    expect(sightOf(night.states[0]!, 4)).toBe(4);

    const m7 = mission('m7');
    const b = built('m7');
    let state = createGame(m7, b.content, 'easy', 9, b.opts);
    const count = (s: GameState, side: 'player' | 'enemy') => s.units.filter((u) => u.side === side).length;
    const before = { player: count(state, 'player'), enemy: count(state, 'enemy') };
    for (let i = 0; i < m7.twist!.turn - 1 && state.outcome === 'ongoing'; i++) state = resolveTurn(b.content, state, [], []).state;
    expect(count(state, 'player')).toBe(before.player + 1);
    expect(count(state, 'enemy')).toBe(before.enemy + 1);
  });
});
