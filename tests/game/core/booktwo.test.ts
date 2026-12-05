import { describe, expect, it } from 'vitest';
import { bookOne, bookTwo, chronicler, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle } from '../../../src/game/core/character';
import { sentenceCount } from '../../../src/game/core/chronicler';
import { readyHero } from '../../../src/game/core/duel';
import { checkOutcome, createGame, FIRE_SHARE, FIRE_TURNS, resolveTurn } from '../../../src/game/core/game';
import { key } from '../../../src/game/core/hex';
import { scoreBattle } from '../../../src/game/core/score';
import type { GameEvent, GameState } from '../../../src/game/core/types';

const mission = (id: string) => missions.find((m) => m.id.startsWith(id))!;
const start = (id: string, difficulty: 'easy' | 'normal' | 'hard' = 'easy'): { state: GameState; content: typeof content } => {
  const m = mission(id);
  const b = buildBattle(content, gameData, m, readyHero(gameData, 'wizard', m.level, 'Mark'));
  return { state: createGame(m, b.content, difficulty, 11, b.opts), content: b.content };
};

describe('the second book', () => {
  it('holds the six remaining chapters for a commander of level 20, each with a question, a field of gear and a title', () => {
    expect(bookOne).toHaveLength(7);
    expect(bookTwo).toHaveLength(6);
    expect(bookTwo.map((m) => m.chapterTitle)).toEqual(['Waging War', 'Tactical Dispositions', 'Energy', 'Variation of Tactics', 'The Army on the March', 'The Attack by Fire']);
    for (const m of bookTwo) {
      expect(m.level, m.id).toBe(20);
      expect(m.choice?.options, m.id).toHaveLength(2);
      expect(m.rewards, m.id).toHaveLength(3);
      expect(m.tutorial?.['1']?.length, m.id).toBeGreaterThan(0);
      for (const line of m.briefing) expect(sentenceCount(line), line).toBeLessThanOrEqual(3);
      const count = (d: 'easy' | 'hard'): number => createGame(m, content, d, 1, {}).units.filter((u) => u.side === 'enemy').length;
      expect(count('easy'), m.id).toBeGreaterThanOrEqual(4);
      expect(count('hard'), m.id).toBeLessThanOrEqual(12);
    }
    // The letter comes at the end of the first book, whatever follows it.
    expect(bookOne[bookOne.length - 1]!.id).toBe('m7-the-nine-situations');
    for (const beat of ['secondBook', 'secondFinale']) for (const line of chronicler.beats[beat]!.any) expect(sentenceCount(line), line).toBeLessThanOrEqual(3);
  });

  it('the wood burns at the end of turn 3: cover is gone and whoever stood in it is alight', () => {
    const { state, content: c } = start('m13');
    expect(state.twist).toEqual({ kind: 'fire', turn: 4 });
    const wooded = (s: GameState): string[] => Object.entries(s.map.terrain).filter(([, t]) => t === 'forest' || t === 'brush').map(([k]) => k);
    expect(wooded(state).length).toBeGreaterThan(10);
    let s = state;
    const events: GameEvent[][] = [];
    for (let turn = 1; turn <= 3; turn++) {
      // Nobody moves: the Tallymen stay under their trees, and the party stays in the open.
      const out = resolveTurn(c, s, [], []);
      events.push(out.events);
      if (turn < 3) expect(wooded(out.state).length).toBe(wooded(state).length);
      s = out.state;
    }
    expect(events[1]!.some((e) => e.t === 'twist' && e.kind === 'fire' && e.phase === 'warning')).toBe(true);
    expect(events[2]!.some((e) => e.t === 'twist' && e.kind === 'fire' && e.phase === 'arrives')).toBe(true);
    expect(wooded(s)).toEqual([]);
    const stood = new Set(wooded(state));
    for (const u of s.units) {
      const burning = u.statuses.find((x) => x.kind === 'dot' && x.dtype === 'fire');
      expect(!!burning, u.id).toBe(stood.has(key(u.pos)));
      if (burning) expect(burning.amount).toBe(Math.max(2, Math.round(u.maxHp * FIRE_SHARE)));
    }
    // Every Tallyman on easy began under the trees. None of the party did.
    expect(s.units.filter((u) => u.side === 'enemy').every((u) => u.statuses.some((x) => x.dtype === 'fire'))).toBe(true);
    expect(s.units.filter((u) => u.side === 'player').some((u) => u.statuses.some((x) => x.dtype === 'fire'))).toBe(false);
    // The fire bites on the turns that follow.
    const hp = (x: GameState): number => x.units.filter((u) => u.side === 'enemy').reduce((a, u) => a + u.hp, 0);
    const after = resolveTurn(c, s, [], []).state;
    expect(hp(after)).toBeLessThan(hp(s));
    expect(FIRE_TURNS).toBe(3);
  });

  it("the captains keep the party out of the trees on the turn the fire is lit", () => {
    const { state, content: c } = start('m13');
    let s = state;
    for (let turn = 1; turn <= 3; turn++) s = resolveTurn(c, s, planOrders(c, s, 'player', 'normal', 1), []).state;
    expect(s.units.filter((u) => u.side === 'player' && u.statuses.some((x) => x.dtype === 'fire'))).toEqual([]);
  });

  it('Stonewatch is won by standing: the battle ends in victory once turn 8 is over', () => {
    const { state } = start('m9');
    expect(checkOutcome(state).outcome).toBe('ongoing');
    expect(checkOutcome({ ...state, turn: 8 }).outcome).toBe('ongoing');
    expect(checkOutcome({ ...state, turn: 9 })).toEqual({ outcome: 'victory', reason: 'hold-out' });
  });

  it('Five Roads is won at the courier post with the fort still standing', () => {
    const { state } = start('m11');
    const post = state.supply.find((x) => x.id === 'courier-post')!;
    post.owner = 'player';
    expect(checkOutcome(state)).toEqual({ outcome: 'victory', reason: 'capture' });
    expect(state.units.some((u) => u.side === 'enemy' && u.state === 'active')).toBe(true);
  });

  it('each new art rewards its own lesson', () => {
    const won = (id: string, change: (s: GameState) => void): number => {
      const s: GameState = { ...structuredClone(start(id).state), outcome: 'victory', turn: 6 };
      change(s);
      return scoreBattle(mission(id), s).art;
    };
    // Waging War: quick, and fed from the enemy's wagons.
    const wagons = (s: GameState): void => void (s.supply.find((x) => x.id === 'pay-wagons')!.owner = 'player');
    expect(won('m8', wagons)).toBeGreaterThan(won('m8', () => {}));
    expect(won('m8', (s) => void (s.turn = 4))).toBeGreaterThan(won('m8', (s) => void (s.turn = 12)));
    // Tactical Dispositions: nobody lost and little damage taken.
    expect(won('m9', () => {})).toBe(300);
    expect(won('m9', (s) => void (s.stats.damageTaken = 60))).toBeLessThan(300);
    expect(won('m9', (s) => void (s.stats.playerLosses = 1))).toBeLessThan(300);
    // Energy: blows that land together.
    const blows = (focused: number) => (s: GameState): void => void Object.assign(s.stats, { attacksOrdered: 10, attacksLanded: 10, focusedAttacks: focused });
    expect(won('m10', blows(5))).toBeGreaterThan(won('m10', blows(1)));
    // Variation of Tactics: the fight that was not needed.
    expect(won('m11', () => {})).toBeGreaterThan(won('m11', (s) => void (s.stats.enemyFallen = 6)));
    // The Attack by Fire: follow the fire quickly and lose no one to it.
    expect(won('m13', (s) => void (s.turn = 6))).toBeGreaterThan(won('m13', (s) => void (s.turn = 14)));
    expect(won('m13', () => {})).toBeGreaterThan(won('m13', (s) => void (s.stats.playerLosses = 2)));
  });

  it('an elk grazes at Reedmere, and a Naturalist may tame it', () => {
    const m = mission('m12');
    expect(m.wild).toEqual([{ templateId: 'great-elk', at: [3, 4], level: 12 }]);
    const { state } = start('m12');
    expect(state.wild).toHaveLength(1);
  });
});
