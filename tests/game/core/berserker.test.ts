import { describe, expect, it } from 'vitest';
import { artManifest, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { chosenTemplate, strengthOf } from '../../../src/game/core/calling';
import { buildBattle, derive, validateSheet, XP_PER_LEVEL } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';

const cls = gameData.classes.find((c) => c.id === 'berserker')!;

describe('the Berserker, a class made for Becks', () => {
  it('is a class of its own that carries a shield, with three specialisations', () => {
    expect(cls.available).toBe(true);
    expect(cls.offhands).toContain('shield');
    expect(cls.specs?.map((s) => s.name)).toEqual(['Shieldbreaker', 'Red Mist', 'Iron Fury']);
    expect(cls.specs?.map((s) => s.role)).toEqual(['damage', 'damage', 'tank']);
    // The old Warrior specialisation keeps its id for saves and goes by a new name, so there is one Berserker.
    const warrior = gameData.classes.find((c) => c.id === 'warrior')!;
    expect(warrior.specs?.find((s) => s.id === 'berserker')?.name).toBe('Reaver');
    expect(gameData.classes.flatMap((c) => [c.name, ...(c.specs ?? []).map((s) => s.name)]).filter((n) => n === 'Berserker')).toHaveLength(1);
  });

  it('makes a legal commander at every level and in every specialisation, shield in hand', () => {
    for (const level of [1, 5, 9]) expect(validateSheet(gameData, readyHero(gameData, 'berserker', level, 'Becks')), `level ${level}`).toEqual([]);
    for (const spec of cls.specs ?? [])
      for (const level of [10, 14, 20]) {
        const s = readyHero(gameData, 'berserker', level, 'Becks', spec.id);
        expect(validateSheet(gameData, s), `${spec.id} ${level}`).toEqual([]);
        const d = derive(gameData, s);
        expect(d.abilities.length, `${spec.id} ${level}`).toBeGreaterThanOrEqual(4);
      }
    const shielded = { ...readyHero(gameData, 'berserker', 1, 'Becks'), weapon: 'axe', offhand: 'shield' };
    expect(validateSheet(gameData, shielded)).toEqual([]);
    const iron = { ...readyHero(gameData, 'berserker', 15, 'Becks', 'iron-fury'), armour: 'plate', weapon: 'axe', offhand: 'large-shield' };
    expect(validateSheet(gameData, iron)).toEqual([]);
  });

  it('gives every talent and ability an id no other class uses', () => {
    const ids = (c: typeof cls): string[] => {
      const out: string[] = [];
      const walk = (o: unknown): void => {
        if (Array.isArray(o)) o.forEach(walk);
        else if (o && typeof o === 'object') {
          const r = o as Record<string, unknown>;
          if (typeof r['id'] === 'string' && ('effects' in r || 'desc' in r)) out.push(r['id']);
          Object.values(r).forEach(walk);
        }
      };
      walk([c.abilities, c.talents, c.specs]);
      return out;
    };
    const others = new Set(gameData.classes.filter((c) => c.id !== 'berserker').flatMap(ids));
    for (const id of new Set(ids(cls))) expect(others.has(id), id).toBe(false);
  });

  it("is what Becks's painting shows, and Becks keeps her Shield Charge as one", () => {
    expect(artManifest.subjects['becks']).toMatchObject({ race: 'human', class: 'berserker', spec: null });
    const def = gameData.family!.find((f) => f.id === 'becks')!;
    const built = chosenTemplate(gameData, content.templates['becks']!, def, { raceId: 'human', classId: 'berserker', specId: 'shieldbreaker' })!;
    expect(built.abilities.map((a) => a.name)).toEqual(['Hew', 'Shield Shove', 'Reckless Blow', 'Shake It Off', 'Shield Charge']);
    expect(strengthOf(gameData, 'berserker').hp).toBeGreaterThan(0.5);
  });

  it('fights a whole battle as a commander at level 12 without breaking a rule', () => {
    const m = missions.find((x) => x.id.startsWith('m4-'))!;
    const sheet = { ...readyHero(gameData, 'berserker', 12, 'Becks', 'red-mist'), xp: 11 * XP_PER_LEVEL };
    const b = buildBattle(content, gameData, m, sheet, ['justine', 'ethan', 'kenny']);
    let s = createGame(m, b.content, 'normal', 99, b.opts);
    while (s.outcome === 'ongoing') s = resolveTurn(b.content, s, planOrders(b.content, s, 'player', 'normal', 1), planOrders(b.content, s, 'enemy', 'normal')).state;
    expect(['victory', 'defeat']).toContain(s.outcome);
  });
});
