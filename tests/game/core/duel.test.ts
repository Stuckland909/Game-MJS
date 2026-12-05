import { describe, expect, it } from 'vitest';
import { content, duelMission, gameData } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { levelOf, validateSheet } from '../../../src/game/core/character';
import { buildDuel, duelResult, flipState, readyHero, RIVAL_TEMPLATE_ID, type Duellist } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';

const duellist = (name: string, classId: string, party: string[], level = 10): Duellist => ({ name, sheet: readyHero(gameData, classId, level, name), party });
const first = duellist('Mark', 'wizard', ['justine', 'ethan', 'kenny']);
const second = duellist('Matt', 'warrior', ['becks', 'izzee', 'maren']);

describe('pass and play', () => {
  it('ready commanders of every class are legal at levels 1, 10 and 20', () => {
    for (const cls of gameData.classes.filter((c) => c.available)) {
      for (const level of [1, 10, 20]) {
        const sheet = readyHero(gameData, cls.id, level, 'Mark');
        expect(validateSheet(gameData, sheet), `${cls.id} ${level}`).toEqual([]);
        expect(levelOf(sheet)).toBe(level);
      }
    }
  });

  it('fields two parties of four, each with a commander, at full strength on both sides', () => {
    const b = buildDuel(content, gameData, duelMission, first, second);
    const state = createGame(duelMission, b.content, 'easy', 5, b.opts);
    const mine = state.units.filter((u) => u.side === 'player');
    const theirs = state.units.filter((u) => u.side === 'enemy');
    expect(mine.map((u) => u.name)).toEqual(['Mark', 'Jus', 'Ety', 'Kenny']);
    expect(theirs.map((u) => u.name)).toEqual(['Matt', 'Becks', 'Izzee', 'Maren']);
    expect(mine.filter((u) => u.isHero)).toHaveLength(1);
    expect(theirs.filter((u) => u.isHero)).toHaveLength(1);
    expect(theirs[0]!.templateId).toBe(RIVAL_TEMPLATE_ID);
    expect(state.duel).toBe(true);
    // The same companion is equally strong in either seat.
    const mirror = buildDuel(content, gameData, duelMission, first, { ...second, party: first.party });
    const s2 = createGame(duelMission, mirror.content, 'hard', 5, mirror.opts);
    const jus = s2.units.filter((u) => u.name === 'Jus');
    expect(jus).toHaveLength(2);
    expect(jus[0]!.maxHp).toBe(jus[1]!.maxHp);
  });

  it('the second player plans on a mirrored field, and those orders stand on the real one', () => {
    const b = buildDuel(content, gameData, duelMission, first, second);
    let state = createGame(duelMission, b.content, 'easy', 5, b.opts);
    const flipped = flipState(state);
    expect(flipped.units.map((u) => u.side)).toEqual(state.units.map((u) => (u.side === 'player' ? 'enemy' : 'player')));
    expect(flipped.supply.map((s) => s.owner)).toEqual(state.supply.map((s) => (s.owner === 'player' ? 'enemy' : 'player')));
    expect(flipState(flipped)).toEqual(state);
    // The bot stands in for both people. The second plans from the mirrored seat.
    let turns = 0;
    while (state.outcome === 'ongoing' && turns < 30) {
      const one = planOrders(b.content, state, 'player', 'normal', 1);
      const two = planOrders(b.content, flipState(state), 'player', 'normal', 2);
      const before = state;
      state = resolveTurn(b.content, state, one, two).state;
      if (turns === 0) {
        // Orders from the mirrored seat moved the second party.
        const moved = state.units.filter((u) => u.side === 'enemy').some((u) => {
          const was = before.units.find((x) => x.id === u.id)!;
          return was.pos.q !== u.pos.q || was.pos.r !== u.pos.r;
        });
        expect(two.length).toBeGreaterThan(0);
        expect(moved).toBe(true);
      }
      turns++;
    }
    expect(state.outcome).not.toBe('ongoing');
    expect(['first', 'second', 'draw']).toContain(duelResult(state));
  });

  it('a commander down ends the duel, and both down is a draw', () => {
    const b = buildDuel(content, gameData, duelMission, first, second);
    const state = createGame(duelMission, b.content, 'easy', 5, b.opts);
    expect(duelResult(state)).toBeUndefined();
    const fell = (side: 'player' | 'enemy' | 'both') => ({
      ...state,
      outcome: 'defeat' as const,
      units: state.units.map((u) => (u.isHero && (side === 'both' || u.side === side) ? { ...u, state: 'fallen' as const, hp: 0 } : u)),
    });
    expect(duelResult(fell('enemy'))).toBe('first');
    expect(duelResult(fell('player'))).toBe('second');
    expect(duelResult(fell('both'))).toBe('draw');
    // Time running out with both standing is a draw.
    expect(duelResult({ ...state, outcome: 'defeat' })).toBe('draw');
  });
});
