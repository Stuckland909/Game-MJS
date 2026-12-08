import { describe, expect, it } from 'vitest';
import { content as baseContent, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { allowedGear, buildBattle, derive, levelOf, suggestedParty, talentTiers, validateSheet, type Sheet } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import type { Difficulty } from '../../../src/game/core/types';

const monk = gameData.classes.find((c) => c.id === 'monk')!;
const specIds = (monk.specs ?? []).map((s) => s.id);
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

describe('Monk', () => {
  it('is an available class with three available specialisations', () => {
    expect(monk.available).toBe(true);
    expect(specIds).toEqual(['striker', 'stone-body', 'serene']);
    for (const spec of monk.specs ?? []) expect(spec.available).toBe(true);
  });

  it('wears no armour and carries nothing in the off hand', () => {
    for (const level of [1, 10, 20]) {
      for (const spec of level === 1 ? [undefined] : specIds) {
        const sheet = readyHero(gameData, 'monk', level, 'Mark', spec);
        expect(sheet.armour).toBe('none');
        expect(sheet.offhand).toBe('none');
        expect(allowedGear(gameData, sheet).armour).toEqual(['none']);
      }
    }
    const sheet = readyHero(gameData, 'monk', 1, 'Mark');
    expect(validateSheet(gameData, { ...sheet, armour: 'cloth' }).join(' ')).toMatch(/cannot wear cloth/);
    expect(validateSheet(gameData, { ...sheet, armour: 'mail' }).join(' ')).toMatch(/cannot wear mail/);
    expect(validateSheet(gameData, { ...sheet, offhand: 'shield' }).join(' ')).toMatch(/off hand/);
  });

  it('gives each specialisation a bonus for wearing no armour, and loses it in cloth', () => {
    for (const spec of monk.specs ?? []) {
      const bonus = spec.noArmourMods!;
      expect(bonus, spec.id).toBeDefined();
      const bare = readyHero(gameData, 'monk', 10, 'Mark', spec.id);
      const clothed: Sheet = { ...bare, armour: 'cloth' };
      const cloth = gameData.gear.armour.find((a) => a.id === 'cloth')!;
      const none = gameData.gear.armour.find((a) => a.id === 'none')!;
      const a = derive(gameData, bare);
      const b = derive(gameData, clothed);
      // Defence: the bonus replaces what cloth would give. Capped at 50% in the engine, which these builds never reach.
      expect(a.defence).toBeCloseTo(b.defence - cloth.defence + (bonus.defence ?? 0), 6);
      expect(a.initiative).toBe(b.initiative - cloth.initiative + none.initiative + (bonus.initiative ?? 0));
      expect(a.healMult).toBeGreaterThanOrEqual(b.healMult);
      if (bonus.healPct) expect(a.healMult).toBeGreaterThan(b.healMult);
      if (bonus.defence) expect(a.defence).toBeGreaterThan(0);
    }
  });

  it('gives the Striker quick hands, the Stone Body its toughness and the Serene its healing', () => {
    const at = (spec: string) => derive(gameData, readyHero(gameData, 'monk', 10, 'Mark', spec));
    const striker = at('striker');
    const stone = at('stone-body');
    const serene = at('serene');
    expect(stone.maxHp).toBeGreaterThan(striker.maxHp);
    expect(stone.defence).toBeGreaterThan(striker.defence);
    expect(striker.physMult).toBeGreaterThan(stone.physMult);
    expect(serene.healMult).toBeGreaterThan(striker.healMult);
    expect(stone.abilities.some((a) => a.effects.some((e) => e.kind === 'dr'))).toBe(true);
    expect(striker.abilities.some((a) => a.effects.some((e) => e.kind === 'stun'))).toBe(true);
    expect(derive(gameData, readyHero(gameData, 'monk', 14, 'Mark', 'stone-body')).abilities.some((a) => a.effects.some((e) => e.kind === 'taunt'))).toBe(true);
    expect(derive(gameData, readyHero(gameData, 'monk', 14, 'Mark', 'serene')).abilities.some((a) => a.effects.some((e) => e.kind === 'haste'))).toBe(true);
  });

  it('has a legal ready hero at level 1, 10 and 20, in every specialisation', () => {
    expect(validateSheet(gameData, readyHero(gameData, 'monk', 1, 'Mark'))).toEqual([]);
    for (const level of [10, 20]) {
      for (const spec of specIds) {
        const sheet = readyHero(gameData, 'monk', level, 'Mark', spec);
        expect(levelOf(sheet)).toBe(level);
        expect(sheet.specId).toBe(spec);
        expect(validateSheet(gameData, sheet), `${spec} at ${level}`).toEqual([]);
      }
    }
  });

  it('starts with three abilities: a blow, a stun and a breath that heals', () => {
    const sheet = readyHero(gameData, 'monk', 1, 'Mark');
    expect(abilityIds(sheet)).toEqual(['open-palm', 'pressure-point', 'steady-breath']);
    const abilities = derive(gameData, sheet).abilities;
    expect(abilities.find((a) => a.id === 'pressure-point')!.effects.some((e) => e.kind === 'stun')).toBe(true);
    expect(abilities.find((a) => a.id === 'steady-breath')!.effects.some((e) => e.kind === 'heal')).toBe(true);
  });

  it('gives each specialisation its abilities at levels 10, 14 and 20', () => {
    const expected: Record<string, string[]> = {
      striker: ['rushing-fists', 'flying-heel', 'quiet-thunder'],
      'stone-body': ['mountain-stance', 'fixed-stare', 'heart-of-stone'],
      serene: ['shared-breath', 'gift-of-pace', 'perfect-calm'],
    };
    for (const spec of monk.specs ?? []) {
      expect((spec.abilities ?? []).map((a) => a.level)).toEqual([10, 14, 20]);
      const own = expected[spec.id]!;
      expect((spec.abilities ?? []).map((a) => a.ability.id)).toEqual(own);
      for (const [i, level] of [10, 14, 20].entries()) {
        const have = abilityIds(readyHero(gameData, 'monk', level, 'Mark', spec.id));
        expect(have).toContain(own[i]);
        for (const later of own.slice(i + 1)) expect(have).not.toContain(later);
      }
      expect(abilityIds(readyHero(gameData, 'monk', 9, 'Mark'))).not.toContain(own[0]);
    }
  });

  it('keeps talent tiers at 3, 6 and 9 and, in each specialisation, at 12, 15 and 18', () => {
    expect((monk.talents ?? []).map((t) => t.level)).toEqual([3, 6, 9]);
    for (const spec of monk.specs ?? []) {
      expect((spec.talents ?? []).map((t) => t.level)).toEqual([12, 15, 18]);
      const sheet = readyHero(gameData, 'monk', 20, 'Mark', spec.id);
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
    for (const l of monk.abilities ?? []) {
      names.push(l.ability.name);
      owned.add(l.ability.id);
    }
    for (const spec of monk.specs ?? []) {
      for (const l of spec.abilities ?? []) {
        names.push(l.ability.name);
        owned.add(l.ability.id);
      }
    }
    for (const t of [...(monk.talents ?? []), ...(monk.specs ?? []).flatMap((s) => s.talents ?? [])]) {
      for (const o of t.options) {
        for (const g of o.grants ?? []) {
          names.push(g.name);
          granted.add(g.id);
        }
        for (const r of o.replaces ?? []) expect(owned.has(r.id), `${o.id} replaces ${r.id}`).toBe(true);
      }
    }
    expect(new Set(names).size).toBe(names.length);
    for (const id of granted) expect(owned.has(id)).toBe(false);
  });

  it('shares no ability name with any other class', () => {
    const collect = (c: (typeof gameData.classes)[number]): Set<string> => {
      const all = [...(c.abilities ?? []), ...(c.specs ?? []).flatMap((s) => s.abilities ?? [])].map((a) => a.ability);
      for (const t of [...(c.talents ?? []), ...(c.specs ?? []).flatMap((s) => s.talents ?? [])]) for (const o of t.options) all.push(...(o.grants ?? []));
      return new Set(all.map((a) => a.name));
    };
    const own = collect(monk);
    for (const c of gameData.classes.filter((x) => x.id !== 'monk')) {
      for (const n of collect(c)) expect(own.has(n), `${n} in ${c.id}`).toBe(false);
    }
  });

  it('runs a battle to an outcome on mission 1 at level 1', () => {
    const sheet = readyHero(gameData, 'monk', 1, 'Mark');
    for (const diff of ['easy', 'normal'] as Difficulty[]) expect(['victory', 'defeat']).toContain(fight(sheet, firstMission, diff, 3));
  });

  it.each(['striker', 'stone-body', 'serene'])('runs a battle to an outcome as a %s on a mission of level 10 or more', (spec) => {
    const sheet = readyHero(gameData, 'monk', Math.max(10, highMission.level), 'Mark', spec);
    for (const seed of [1, 2]) expect(['victory', 'defeat']).toContain(fight(sheet, highMission, 'normal', seed));
  });
});
