import { describe, expect, it } from 'vitest';
import { content, findMission, gameData, makeSkirmish, skirmishText } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, suggestedParty } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { isSkirmish, parseSkirmishId, skirmishId } from '../../../src/game/core/skirmish';
import { TERRAIN, TERRAIN_CODES } from '../../../src/game/core/types';

describe('skirmish maps', () => {
  it('the same seed and level always give the same field, and other seeds give other fields', () => {
    expect(makeSkirmish(7, 5)).toEqual(makeSkirmish(7, 5));
    const maps = new Set(Array.from({ length: 30 }, (_, i) => makeSkirmish(i + 1, 5).map.join('/')));
    expect(maps.size).toBeGreaterThan(25);
    const titles = new Set(Array.from({ length: 30 }, (_, i) => makeSkirmish(i + 1, 5).title));
    expect(titles.size).toBeGreaterThan(10);
  });

  it('an id carries the seed and level, and anything else is refused', () => {
    const m = makeSkirmish(123456, 12);
    expect(m.id).toBe(skirmishId(123456, 12));
    expect(isSkirmish(m.id)).toBe(true);
    expect(parseSkirmishId(m.id)).toEqual({ seed: 123456, level: 12 });
    expect(findMission(m.id)).toEqual(m);
    for (const bad of ['skirmish:1:0', 'skirmish:1:21', 'skirmish:-1:5', 'skirmish:1:5:9', 'skirmish:abc:5', 'skirmish:99999999999:5', 'skirmish:1']) expect(parseSkirmishId(bad), bad).toBeUndefined();
    expect(findMission('skirmish:1:99')).toBeUndefined();
  });

  it('every field is seven wide for a phone, every start hex is open, and the battle can begin', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const level of [1, 7, 13, 20]) {
        const m = makeSkirmish(seed, level);
        expect(m.map.length).toBe(9);
        for (const row of m.map) expect(row.length).toBe(7);
        for (const who of [...m.party, ...m.enemies, ...m.supply]) {
          const t = TERRAIN_CODES[m.map[who.at[1]]![who.at[0]]!]!;
          expect(TERRAIN[t].passable, `${m.id} ${who.at.join(',')}`).toBe(true);
        }
        // createGame throws if two units share a hex or a unit stands on bad ground.
        const hero = readyHero(gameData, 'wizard', level, 'Mark');
        const b = buildBattle(content, gameData, m, hero, suggestedParty(content, gameData, m, hero));
        const s = createGame(m, b.content, 'hard', seed, b.opts);
        expect(s.units.filter((u) => u.side === 'player').length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('the band grows with the level, always has one leader, and only fields troops the level allows', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const level of [1, 4, 7, 10, 13, 20]) {
        const m = makeSkirmish(seed, level);
        const leaders = m.enemies.filter((e) => skirmishText.leaders.some((l) => l.id === e.templateId));
        expect(leaders.length).toBe(1);
        expect(leaders[0]!.templateId).toBe(level >= 13 ? 'warlord' : 'raider-captain');
        for (const e of m.enemies.filter((x) => !leaders.includes(x))) expect(skirmishText.foes.find((f) => f.id === e.templateId)!.from).toBeLessThanOrEqual(level);
        expect(m.enemies.length).toBeGreaterThanOrEqual(5);
        expect(m.enemies.length).toBeLessThanOrEqual(7);
        expect(m.enemies.filter((e) => e.templateId === 'war-shaman').length).toBeLessThanOrEqual(1);
        expect(m.rewards?.length).toBe(3);
        expect(m.level).toBe(level);
      }
    }
  });

  it('the bot can finish a skirmish of each kind', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const m = makeSkirmish(seed, 4);
      kinds.add(m.objectives[0]!.kind);
      const hero = readyHero(gameData, 'wizard', 4, 'Mark');
      const b = buildBattle(content, gameData, m, hero, suggestedParty(content, gameData, m, hero));
      let s = createGame(m, b.content, 'easy', seed, b.opts);
      while (s.outcome === 'ongoing') s = resolveTurn(b.content, s, planOrders(b.content, s, 'player', 'normal', 1), planOrders(b.content, s, 'enemy', 'easy')).state;
      expect(['victory', 'defeat']).toContain(s.outcome);
    }
    expect([...kinds].sort()).toEqual(['capture', 'rout']);
  });
});
