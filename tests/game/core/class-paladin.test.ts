import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, suggestedParty, talentTiers, validateSheet, type Sheet } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import type { Difficulty } from '../../../src/game/core/types';

const CLASS_ID = 'paladin';
const cls = gameData.classes.find((c) => c.id === CLASS_ID)!;
const specIds = (cls.specs ?? []).map((s) => s.id);
// Every people adds one skill of its own. These tests look at what the class gives.
const folk = new Set(gameData.races.map((r) => r.trait.grants?.id));
const idsOf = (s: Sheet): string[] => derive(gameData, s).abilities.map((a) => a.id).filter((id) => !folk.has(id));

/** The bot loop from scripts/bot.ts: a competent bot in the player's seat, the enemy planner opposite. */
function playOut(sheet: Sheet, missionId: string, difficulty: Difficulty, seed: number): string {
  const mission = missions.find((m) => m.id === missionId)!;
  const { content: c, opts } = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet));
  let s = createGame(mission, c, difficulty, seed * 7919, opts);
  let guard = 0;
  while (s.outcome === 'ongoing' && guard++ < 80) {
    s = resolveTurn(c, s, planOrders(c, s, 'player', 'normal', 1), planOrders(c, s, 'enemy', difficulty)).state;
  }
  return s.outcome;
}

describe('Paladin', () => {
  it('is an available front-liner with three specialisations', () => {
    expect(cls.available).toBe(true);
    expect(cls.role).toBe('tank');
    expect(specIds).toEqual(['protector', 'lightbringer', 'avenger']);
    for (const spec of cls.specs ?? []) expect(spec.available).toBe(true);
    expect(cls.party).toHaveLength(3);
    for (const id of cls.party ?? []) expect(content.templates[id]).toBeDefined();
  });

  it('builds a legal commander at level 1 with three abilities', () => {
    const sheet = readyHero(gameData, CLASS_ID, 1, 'Mark');
    expect(validateSheet(gameData, sheet)).toEqual([]);
    expect(idsOf(sheet)).toEqual(['vowed-blow', 'sworn-shield', 'sunbrand']);
  });

  for (const specId of specIds) {
    it(`builds legal ${specId} commanders at levels 10 and 20`, () => {
      for (const level of [10, 20]) {
        const sheet = readyHero(gameData, CLASS_ID, level, 'Mark', specId);
        expect(sheet.specId).toBe(specId);
        expect(validateSheet(gameData, sheet)).toEqual([]);
      }
    });

    it(`gives ${specId} its abilities at levels 10, 14 and 20`, () => {
      const spec = cls.specs!.find((s) => s.id === specId)!;
      const own = spec.abilities!;
      expect(own.map((a) => a.level)).toEqual([10, 14, 20]);
      const base = ['vowed-blow', 'sworn-shield', 'sunbrand'];
      const at = (level: number): string[] => idsOf(readyHero(gameData, CLASS_ID, level, 'Mark', specId));
      expect(at(10)).toEqual(expect.arrayContaining([...base, own[0]!.ability.id]));
      expect(at(10)).not.toContain(own[1]!.ability.id);
      expect(at(13)).not.toContain(own[1]!.ability.id);
      expect(at(14)).toContain(own[1]!.ability.id);
      expect(at(19)).not.toContain(own[2]!.ability.id);
      expect(at(20)).toContain(own[2]!.ability.id);
    });

    it(`puts the ${specId} talent tiers at 3, 6, 9 and 12, 15, 18 with two options each`, () => {
      const tiers = talentTiers(gameData, readyHero(gameData, CLASS_ID, 20, 'Mark', specId));
      expect(tiers.map((t) => t.level)).toEqual([3, 6, 9, 12, 15, 18]);
      for (const t of tiers) expect(t.options).toHaveLength(2);
    });

    it(`lets ${specId} take either option of every tier without breaking the rules`, () => {
      const base = readyHero(gameData, CLASS_ID, 20, 'Mark', specId);
      const tiers = talentTiers(gameData, base);
      for (const pick of [0, 1]) {
        const talents: Record<string, string> = {};
        for (const t of tiers) talents[String(t.level)] = t.options[pick]!.id;
        const sheet: Sheet = { ...base, talents };
        expect(validateSheet(gameData, sheet)).toEqual([]);
        const ids = idsOf(sheet);
        expect(new Set(ids).size).toBe(ids.length);
      }
    });

    it(`plays ${specId} through a level 10 and a level 20 battle without throwing`, () => {
      for (const [level, missionId] of [[10, 'm4-manoeuvring'], [20, 'm8-waging-war']] as const) {
        const sheet = readyHero(gameData, CLASS_ID, level, 'Mark', specId);
        for (const seed of [1, 2, 3]) expect(['victory', 'defeat', 'draw']).toContain(playOut(sheet, missionId, 'normal', seed));
      }
    });
  }

  it('plays mission 1 at level 1 to an outcome on every difficulty', () => {
    const sheet = readyHero(gameData, CLASS_ID, 1, 'Mark');
    for (const difficulty of ['easy', 'normal', 'hard'] as const) {
      for (const seed of [1, 2, 3]) expect(['victory', 'defeat', 'draw']).toContain(playOut(sheet, missions[0]!.id, difficulty, seed));
    }
  });

  it('keeps its specialisations apart: the Protector guards, the Lightbringer heals, the Avenger charges', () => {
    const kinds = (specId: string): string[] =>
      derive(gameData, readyHero(gameData, CLASS_ID, 20, 'Mark', specId)).abilities.flatMap((a) => a.effects.map((e) => e.kind));
    expect(kinds('protector')).toEqual(expect.arrayContaining(['taunt', 'shield', 'dr']));
    expect(kinds('lightbringer')).toEqual(expect.arrayContaining(['heal', 'ward', 'cleanse']));
    expect(kinds('avenger')).toEqual(expect.arrayContaining(['movement', 'damage']));
  });

  it('puts the oath on others: shields land on allies, and Stand Forth draws the enemy onto the Protector', () => {
    const abilities = derive(gameData, readyHero(gameData, CLASS_ID, 14, 'Mark', 'protector')).abilities;
    expect(abilities.find((a) => a.id === 'sworn-shield')?.target).toBe('ally');
    expect(abilities.find((a) => a.id === 'shield-the-weak')?.target).toBe('ally');
    const stand = abilities.find((a) => a.id === 'stand-forth')!;
    expect(stand.target).toBe('self');
    expect(stand.effects.map((e) => e.kind)).toContain('taunt');
  });

  it('keeps the Protector out of plate until level 15 and puts the Avenger in a two-handed weapon', () => {
    const protector = cls.specs!.find((s) => s.id === 'protector')!;
    expect(protector.armour).toContain('plate');
    expect(protector.armourFromLevel?.plate).toBe(15);
    const early = { ...readyHero(gameData, CLASS_ID, 10, 'Mark', 'protector'), armour: 'plate' };
    expect(validateSheet(gameData, early).join(' ')).toMatch(/cannot wear/);
    const late = { ...readyHero(gameData, CLASS_ID, 15, 'Mark', 'protector'), armour: 'plate' };
    expect(validateSheet(gameData, late)).toEqual([]);
    const avenger = { ...readyHero(gameData, CLASS_ID, 10, 'Mark', 'avenger'), weapon: 'greatsword', offhand: 'none' };
    expect(validateSheet(gameData, avenger)).toEqual([]);
  });

  it('hits harder as an Avenger than as a Protector', () => {
    const best = (specId: string): number =>
      Math.max(...derive(gameData, readyHero(gameData, CLASS_ID, 20, 'Mark', specId)).abilities.flatMap((a) => a.effects.flatMap((e) => (e.kind === 'damage' ? [e.amount] : []))));
    expect(best('avenger')).toBeGreaterThan(best('protector'));
  });
});
