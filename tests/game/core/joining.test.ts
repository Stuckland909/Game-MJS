import { describe, expect, it } from 'vitest';
import { content, gameData, missions, roster } from '../../../src/game/config';
import { hasJoined, joinsAfter, nextToJoin, quickStartSheet } from '../../../src/game/core/character';
import { soundParty } from '../../../src/game/core/calling';

const WIN = { best: 100, difficulty: 'normal', turns: 5 };
const order = missions.map((m) => m.id);
const seven = roster.filter((c) => c.joins);

describe('the seven companions who join as the campaign is won', () => {
  it('brings one after each of the first seven missions, in the order Matt agreed', () => {
    expect(seven.map((c) => [c.id, c.joins])).toEqual(
      expect.arrayContaining([
        ['brannoc', 'm1-laying-plans'],
        ['maren', 'm2-attack-by-stratagem'],
        ['nettle', 'm3-weak-points-and-strong'],
        ['garrow', 'm4-manoeuvring'],
        ['osric', 'm5-terrain'],
        ['sable', 'm6-the-use-of-spies'],
        ['tamsin', 'm7-the-nine-situations'],
      ]),
    );
    expect(seven.length).toBe(7);
    expect(seven.map((c) => c.joins).sort()).toEqual(order.slice(0, 7).sort());
    // Each has a people the game knows and a gender, so the roster shows a painting.
    for (const c of seven) {
      expect(gameData.races.some((r) => r.id === c.raceId), c.id).toBe(true);
      expect(c.gender, c.id).toMatch(/^[fm]$/);
      expect(c.personal, c.id).toBeUndefined();
    }
  });

  it('keeps the family and Basher in the company from the start', () => {
    for (const c of roster.filter((x) => x.personal)) {
      expect(c.joins, c.id).toBeUndefined();
      expect(hasJoined(c, undefined), c.id).toBe(true);
      expect(hasJoined(c, {}), c.id).toBe(true);
    }
  });

  it('offers a companion only once the mission that brings them is won', () => {
    const brannoc = seven.find((c) => c.id === 'brannoc')!;
    const maren = seven.find((c) => c.id === 'maren')!;
    expect(hasJoined(brannoc, undefined)).toBe(false);
    expect(hasJoined(brannoc, {})).toBe(false);
    expect(hasJoined(brannoc, { 'm1-laying-plans': WIN })).toBe(true);
    expect(hasJoined(maren, { 'm1-laying-plans': WIN })).toBe(false);
    // A save that has passed several stages holds everyone whose stage it has passed.
    const far = Object.fromEntries(order.slice(0, 7).map((id) => [id, WIN]));
    for (const c of seven) expect(hasJoined(c, far), c.id).toBe(true);
  });

  it('announces a companion on the first win alone', () => {
    expect(joinsAfter(roster, 'm1-laying-plans', {}).map((c) => c.id)).toEqual(['brannoc']);
    expect(joinsAfter(roster, 'm1-laying-plans', undefined).map((c) => c.id)).toEqual(['brannoc']);
    expect(joinsAfter(roster, 'm1-laying-plans', { 'm1-laying-plans': WIN })).toEqual([]);
    expect(joinsAfter(roster, 'm8-waging-war', {})).toEqual([]);
    expect(joinsAfter(roster, 'skirmish', {})).toEqual([]);
  });

  it('names the next to join in campaign order, and no one once all seven are in', () => {
    expect(nextToJoin(roster, order, {})?.id).toBe('brannoc');
    expect(nextToJoin(roster, order, { 'm1-laying-plans': WIN })?.id).toBe('maren');
    // A mission won out of turn does not hide the earlier companion still to come.
    expect(nextToJoin(roster, order, { 'm2-attack-by-stratagem': WIN })?.id).toBe('brannoc');
    expect(nextToJoin(roster, order, Object.fromEntries(order.map((id) => [id, WIN])))).toBeUndefined();
  });

  it('suggests no one who has yet to join', () => {
    const pool = roster.filter((c) => !c.joins).map((c) => c.templateId);
    const all = roster.map((c) => c.templateId);
    for (const cls of gameData.classes.filter((c) => c.available)) {
      const sheet = { ...quickStartSheet('Mark'), classId: cls.id };
      for (const m of missions) {
        const party = soundParty(content, gameData, m, sheet, pool);
        expect(party.every((id) => pool.includes(id)), `${cls.id} ${m.id} ${party.join()}`).toBe(true);
        expect(new Set(party).size, `${cls.id} ${m.id}`).toBe(party.length);
        expect(party.length).toBe(soundParty(content, gameData, m, sheet, all).length);
      }
    }
  });
});
