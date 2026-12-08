import { describe, expect, it } from 'vitest';
import { content as baseContent, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, FORM_LEVELS, suggestedParty, talentTiers, validateSheet, type Sheet } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import type { Difficulty } from '../../../src/game/core/types';

const druid = gameData.classes.find((c) => c.id === 'druid')!;
const specs = ['shifter', 'grovekeeper', 'tempest'];
// Every people adds one skill of its own. These tests look at what the class gives.
const folk = new Set(gameData.races.map((r) => r.trait.grants?.id));
const abilityIds = (sheet: Sheet): string[] => derive(gameData, sheet).abilities.map((a) => a.id).filter((id) => !folk.has(id));

/** The first mission whose enemies are level 10 or more. */
const lateMission = missions.find((m) => m.level >= 10)!;

/** A bot-versus-bot battle, as scripts/bot.ts plays it. Returns the outcome. */
function play(sheet: Sheet, mission: (typeof missions)[number], difficulty: Difficulty, seed: number): string {
  const { content, opts } = buildBattle(baseContent, gameData, mission, sheet, suggestedParty(baseContent, gameData, mission, sheet));
  let s = createGame(mission, content, difficulty, seed * 7919, opts);
  while (s.outcome === 'ongoing') {
    s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal', 1), planOrders(content, s, 'enemy', difficulty)).state;
  }
  return s.outcome;
}

describe('Druid', () => {
  it('is an available class with three available specialisations', () => {
    expect(druid.available).toBe(true);
    expect(druid.specs).toHaveLength(3);
    expect((druid.specs ?? []).map((s) => s.id)).toEqual(specs);
    for (const s of druid.specs ?? []) expect(s.available).toBe(true);
    expect(druid.growth).toBeDefined();
    expect(druid.party).toHaveLength(3);
    for (const id of druid.party ?? []) expect(baseContent.templates[id]).toBeDefined();
  });

  it('gives a legal sheet at level 1', () => {
    const sheet = readyHero(gameData, 'druid', 1, 'Mark');
    expect(validateSheet(gameData, sheet)).toEqual([]);
    expect(sheet.classId).toBe('druid');
  });

  it('opens with three abilities at level 1 and three talent tiers at 3, 6 and 9', () => {
    expect((druid.abilities ?? []).map((a) => a.level)).toEqual([1, 1, 1]);
    expect((druid.talents ?? []).map((t) => t.level)).toEqual([3, 6, 9]);
    for (const tier of druid.talents ?? []) expect(tier.options).toHaveLength(2);
    expect(abilityIds(readyHero(gameData, 'druid', 1, 'Mark'))).toEqual(['thornshot', 'dew-balm', 'nettle-sting']);
  });

  for (const specId of specs) {
    describe(specId, () => {
      const spec = druid.specs?.find((s) => s.id === specId)!;

      it('gives a legal sheet at levels 10 and 20', () => {
        for (const level of [10, 20]) {
          const sheet = readyHero(gameData, 'druid', level, 'Mark', specId);
          expect(sheet.specId).toBe(specId);
          expect(validateSheet(gameData, sheet)).toEqual([]);
        }
      });

      it('has talent tiers at 3, 6, 9, 12, 15 and 18, two options each', () => {
        const sheet = readyHero(gameData, 'druid', 20, 'Mark', specId);
        const tiers = talentTiers(gameData, sheet);
        expect(tiers.map((t) => t.level)).toEqual([3, 6, 9, 12, 15, 18]);
        for (const t of tiers) expect(t.options).toHaveLength(2);
        expect(Object.keys(sheet.talents)).toHaveLength(6);
      });

      it('brings its abilities at levels 10, 14 and 20', () => {
        expect((spec.abilities ?? []).map((a) => a.level)).toEqual([10, 14, 20]);
        const own = (spec.abilities ?? []).map((a) => a.ability.id);
        const at = (level: number): string[] => abilityIds(readyHero(gameData, 'druid', level, 'Mark', specId)).filter((id) => own.includes(id));
        expect(at(9)).toEqual([]);
        expect(at(10)).toEqual([own[0]]);
        expect(at(13)).toEqual([own[0]]);
        expect(at(14)).toEqual([own[0], own[1]]);
        expect(at(19)).toEqual([own[0], own[1]]);
        expect(at(20)).toEqual(own);
      });

      it('gives every ability a description', () => {
        const all = [...(spec.abilities ?? []).map((a) => a.ability), ...(spec.talents ?? []).flatMap((t) => t.options.flatMap((o) => [...(o.grants ?? []), ...(o.replaces ?? [])]))];
        for (const a of all) expect(a.desc.length).toBeGreaterThan(10);
      });
    });
  }

  it('Shifter takes the forms of its race at levels 10, 14 and 20', () => {
    expect(druid.specs?.find((s) => s.id === 'shifter')?.forms).toBe(true);
    const shifts = (level: number): string[] => abilityIds(readyHero(gameData, 'druid', level, 'Mark', 'shifter')).filter((id) => id.startsWith('shift-'));
    expect(FORM_LEVELS).toEqual([10, 14, 20]);
    expect(shifts(9)).toEqual([]);
    expect(shifts(10)).toEqual(['shift-0']);
    expect(shifts(14)).toEqual(['shift-0', 'shift-1']);
    expect(shifts(20)).toEqual(['shift-0', 'shift-1', 'shift-2']);
  });

  it('Grovekeeper regenerates and Tempest does not', () => {
    expect(derive(gameData, readyHero(gameData, 'druid', 10, 'Mark', 'grovekeeper')).passives).toContain('regen');
    expect(derive(gameData, readyHero(gameData, 'druid', 10, 'Mark', 'tempest')).passives).not.toContain('regen');
  });

  it('plays a bot battle on mission 1 to an outcome', () => {
    const sheet = readyHero(gameData, 'druid', 1, 'Mark');
    for (const difficulty of ['easy', 'normal', 'hard'] as Difficulty[]) {
      expect(['victory', 'defeat']).toContain(play(sheet, missions[0]!, difficulty, 3));
    }
  });

  for (const specId of specs) {
    it(`plays a bot battle on a level ${lateMission.level} mission as ${specId} to an outcome`, () => {
      const sheet = readyHero(gameData, 'druid', Math.max(10, lateMission.level), 'Mark', specId);
      for (const seed of [1, 2]) expect(['victory', 'defeat']).toContain(play(sheet, lateMission, 'normal', seed));
    });
  }
});
