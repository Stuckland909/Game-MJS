import { describe, expect, it } from 'vitest';
import { content as baseContent, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, levelOf, suggestedParty, talentTiers, validateSheet, type Sheet } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import type { Difficulty } from '../../../src/game/core/types';

const rogue = gameData.classes.find((c) => c.id === 'rogue')!;
const specIds = (rogue.specs ?? []).map((s) => s.id);
const firstMission = missions[0]!;
const highMission = missions.find((m) => m.level >= 10)!;

// Every people adds one skill of its own. These tests look at what the class gives.
const folk = new Set(gameData.races.map((r) => r.trait.grants?.id));
const abilityIds = (sheet: Sheet): string[] => derive(gameData, sheet).abilities.map((a) => a.id).filter((id) => !folk.has(id));

/** One bot-versus-bot battle, as scripts/bot.ts plays it. */
function fight(sheet: Sheet, mission: typeof firstMission, diff: Difficulty, seed: number): string {
  const { content, opts } = buildBattle(baseContent, gameData, mission, sheet, suggestedParty(baseContent, gameData, mission, sheet));
  let s = createGame(mission, content, diff, seed * 7919, opts);
  while (s.outcome === 'ongoing') {
    s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal', 1), planOrders(content, s, 'enemy', diff)).state;
  }
  return s.outcome;
}

describe('Rogue', () => {
  it('is an available class with three available specialisations', () => {
    expect(rogue.available).toBe(true);
    expect(specIds).toEqual(['assassin', 'trickster', 'poisoner']);
    for (const spec of rogue.specs ?? []) expect(spec.available).toBe(true);
  });

  it('is quick and frail beside the Warrior', () => {
    const warrior = gameData.classes.find((c) => c.id === 'warrior')!;
    expect(rogue.initiative!).toBeGreaterThan(warrior.initiative!);
    const r = derive(gameData, readyHero(gameData, 'rogue', 1, 'Mark'));
    const w = derive(gameData, readyHero(gameData, 'warrior', 1, 'Mark'));
    expect(r.maxHp).toBeLessThan(w.maxHp);
    expect(r.initiative).toBeGreaterThan(w.initiative);
  });

  it('has a legal ready hero at level 1, 10 and 20, in every specialisation', () => {
    expect(validateSheet(gameData, readyHero(gameData, 'rogue', 1, 'Mark'))).toEqual([]);
    for (const level of [10, 20]) {
      for (const spec of specIds) {
        const sheet = readyHero(gameData, 'rogue', level, 'Mark', spec);
        expect(levelOf(sheet)).toBe(level);
        expect(sheet.specId).toBe(spec);
        expect(validateSheet(gameData, sheet), `${spec} at ${level}`).toEqual([]);
      }
    }
  });

  it('starts with three abilities, and poison and stealth among them', () => {
    const sheet = readyHero(gameData, 'rogue', 1, 'Mark');
    expect(abilityIds(sheet)).toEqual(['quick-cut', 'venom-edge', 'dusk-step']);
    const abilities = derive(gameData, sheet).abilities;
    expect(abilities.find((a) => a.id === 'venom-edge')!.effects.some((e) => e.kind === 'dot')).toBe(true);
    expect(abilities.find((a) => a.id === 'dusk-step')!.effects.some((e) => e.kind === 'stealth')).toBe(true);
  });

  it('gives each specialisation its abilities at levels 10, 14 and 20', () => {
    const expected: Record<string, string[]> = {
      assassin: ['unseen-thrust', 'slip-behind', 'last-breath'],
      trickster: ['straw-man', 'sleight-of-hand', 'caltrop-field'],
      poisoner: ['black-vial', 'choking-mist', 'slow-death'],
    };
    for (const spec of rogue.specs ?? []) {
      expect((spec.abilities ?? []).map((a) => a.level)).toEqual([10, 14, 20]);
      const own = expected[spec.id]!;
      expect((spec.abilities ?? []).map((a) => a.ability.id)).toEqual(own);
      for (const [i, level] of [10, 14, 20].entries()) {
        const have = abilityIds(readyHero(gameData, 'rogue', level, 'Mark', spec.id));
        expect(have).toContain(own[i]);
        for (const later of own.slice(i + 1)) expect(have).not.toContain(later);
      }
      expect(abilityIds(readyHero(gameData, 'rogue', 9, 'Mark'))).not.toContain(own[0]);
    }
  });

  it('keeps talent tiers at 3, 6 and 9 and, in each specialisation, at 12, 15 and 18', () => {
    expect((rogue.talents ?? []).map((t) => t.level)).toEqual([3, 6, 9]);
    for (const spec of rogue.specs ?? []) {
      expect((spec.talents ?? []).map((t) => t.level)).toEqual([12, 15, 18]);
      const sheet = readyHero(gameData, 'rogue', 20, 'Mark', spec.id);
      const tiers = talentTiers(gameData, sheet);
      expect(tiers.map((t) => t.level)).toEqual([3, 6, 9, 12, 15, 18]);
      for (const t of tiers) expect(t.options).toHaveLength(2);
      expect(Object.keys(sheet.talents).sort((a, b) => Number(a) - Number(b))).toEqual(['3', '6', '9', '12', '15', '18']);
    }
  });

  it('uses only unique ability names, and each talent that replaces an ability keeps its id', () => {
    const names: string[] = [];
    const granted = new Set<string>();
    const owned = new Set<string>();
    const note = (a: { id: string; name: string }, own: boolean): void => {
      if (own) owned.add(a.id);
      else granted.add(a.id);
    };
    for (const l of rogue.abilities ?? []) {
      names.push(l.ability.name);
      note(l.ability, true);
    }
    for (const spec of rogue.specs ?? []) {
      for (const l of spec.abilities ?? []) {
        names.push(l.ability.name);
        note(l.ability, true);
      }
    }
    for (const t of [...(rogue.talents ?? []), ...(rogue.specs ?? []).flatMap((s) => s.talents ?? [])]) {
      for (const o of t.options) {
        for (const g of o.grants ?? []) {
          names.push(g.name);
          note(g, false);
        }
        for (const r of o.replaces ?? []) expect(owned.has(r.id), `${o.id} replaces ${r.id}`).toBe(true);
      }
    }
    expect(new Set(names).size).toBe(names.length);
    for (const id of granted) expect(owned.has(id)).toBe(false);
  });

  it('shares no ability name with any other class', () => {
    const own = new Set<string>();
    const walk = (c: (typeof gameData.classes)[number], into: Set<string>): void => {
      const all = [...(c.abilities ?? []), ...(c.specs ?? []).flatMap((s) => s.abilities ?? [])].map((a) => a.ability);
      for (const t of [...(c.talents ?? []), ...(c.specs ?? []).flatMap((s) => s.talents ?? [])]) for (const o of t.options) all.push(...(o.grants ?? []));
      for (const a of all) into.add(a.name);
    };
    walk(rogue, own);
    const others = new Set<string>();
    for (const c of gameData.classes.filter((x) => x.id !== 'rogue' && x.id !== 'monk')) walk(c, others);
    for (const n of own) expect(others.has(n), n).toBe(false);
  });

  it('plays its stealth and poison as written', () => {
    const sheet = readyHero(gameData, 'rogue', 20, 'Mark', 'trickster');
    const abilities = derive(gameData, sheet).abilities;
    const straw = abilities.find((a) => a.id === 'straw-man')!;
    expect(straw.effects.map((e) => e.kind)).toEqual(['decoy', 'stealth']);
    const poisoner = derive(gameData, readyHero(gameData, 'rogue', 20, 'Mark', 'poisoner')).abilities;
    for (const id of ['black-vial', 'choking-mist', 'slow-death']) expect(poisoner.find((a) => a.id === id)!.effects.some((e) => e.kind === 'dot')).toBe(true);
  });

  it('runs a battle to an outcome on mission 1 at level 1', () => {
    const sheet = readyHero(gameData, 'rogue', 1, 'Mark');
    for (const diff of ['easy', 'normal'] as Difficulty[]) expect(['victory', 'defeat']).toContain(fight(sheet, firstMission, diff, 3));
  });

  it.each(['assassin', 'trickster', 'poisoner'])('runs a battle to an outcome as a %s on a mission of level 10 or more', (spec) => {
    const sheet = readyHero(gameData, 'rogue', Math.max(10, highMission.level), 'Mark', spec);
    for (const seed of [1, 2]) expect(['victory', 'defeat']).toContain(fight(sheet, highMission, 'normal', seed));
  });
});
