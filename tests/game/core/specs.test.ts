import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import {
  allowedGear,
  buildBattle,
  derive,
  fitGear,
  FORM_PREFIX,
  needsSpec,
  openOptions,
  pendingTalents,
  quickStartSheet,
  talentTiers,
  validateSheet,
  type Sheet,
} from '../../../src/game/core/character';
import { createGame, resolveTurn } from '../../../src/game/core/game';

const mission = missions[0]!;
const L10 = 900;
const L20 = 1900;
const wizard = (over: Partial<Sheet> = {}): Sheet => ({ ...quickStartSheet('Mark'), ...over });
const warrior = (over: Partial<Sheet> = {}): Sheet => {
  const s: Sheet = { ...quickStartSheet('Mark'), classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'fighting-fit'], backgroundId: 'soldier', ...over };
  fitGear(gameData, s);
  return { ...s, ...(over.armour ? { armour: over.armour } : {}), ...(over.weapon ? { weapon: over.weapon } : {}), ...(over.offhand ? { offhand: over.offhand } : {}) };
};
const ids = (s: Sheet): string[] => derive(gameData, s).abilities.map((a) => a.id);

describe('specialisations', () => {
  it('asks for a specialisation at level 10 and not before', () => {
    expect(needsSpec(gameData, wizard({ xp: 800 }))).toBe(false);
    expect(needsSpec(gameData, wizard({ xp: L10 }))).toBe(true);
    expect(needsSpec(gameData, wizard({ xp: L10, specId: 'arcane' }))).toBe(false);
    expect(validateSheet(gameData, wizard({ xp: 800, specId: 'arcane' })).join(' ')).toMatch(/level 10/);
  });

  it('gives every Wizard and Warrior specialisation abilities at 10, 14 and 20 and talents at 12, 15 and 18', () => {
    for (const cls of gameData.classes.filter((c) => c.id === 'wizard' || c.id === 'warrior')) {
      expect(cls.specs).toHaveLength(3);
      for (const spec of cls.specs ?? []) {
        expect(spec.available).toBe(true);
        expect((spec.talents ?? []).map((t) => t.level)).toEqual([12, 15, 18]);
        if (!spec.forms) expect((spec.abilities ?? []).map((a) => a.level)).toEqual([10, 14, 20]);
      }
    }
  });

  it('never reuses an ability name across the six trees', () => {
    const names: string[] = [];
    for (const cls of gameData.classes) for (const spec of cls.specs ?? []) for (const a of spec.abilities ?? []) names.push(a.ability.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('Arcane: gate at 10, provisions at 14, starfall at 20, and talents reshape them', () => {
    expect(ids(wizard({ xp: L10, specId: 'arcane' }))).toContain('planar-gate');
    expect(ids(wizard({ xp: L10, specId: 'arcane' }))).not.toContain('conjure-provisions');
    const top = wizard({ xp: L20, specId: 'arcane', talents: { '12': 'steady-gate', '15': 'tonic', '18': 'phase-step' } });
    expect(validateSheet(gameData, top)).toEqual([]);
    const d = derive(gameData, top);
    expect(d.abilities.map((a) => a.id)).toEqual(expect.arrayContaining(['planar-gate', 'conjure-provisions', 'starfall', 'phase-step']));
    expect(d.abilities.find((a) => a.id === 'planar-gate')?.effects[0]).toMatchObject({ kind: 'portal', turns: 5 });
    expect(d.abilities.find((a) => a.id === 'conjure-provisions')?.effects[0]).toMatchObject({ itemId: 'potion' });
    const gate = d.abilities.find((a) => a.id === 'planar-gate')!;
    const longest = Math.max(...gameData.classes.flatMap((c) => [...(c.abilities ?? []), ...(c.specs ?? []).flatMap((s) => s.abilities ?? [])]).map((a) => a.ability.cooldown));
    expect(gate.cooldown).toBe(longest);
    expect(gate.effects.some((e) => e.kind === 'rest')).toBe(true);
  });

  it('Elemental: three talents cover one or two elements, never three', () => {
    const base = wizard({ xp: L20, specId: 'elemental' });
    const tier = (lvl: number) => talentTiers(gameData, base).find((t) => t.level === lvl)!;
    // First pick: the four opening talents, one per element.
    expect(openOptions(gameData, base, tier(12)).map((o) => o.id).sort()).toEqual(['flame-lance', 'gust', 'stone-skin', 'tide-lash']);
    // One element all the way: frost magic and the blizzard.
    const water = { ...base, talents: { '12': 'tide-lash', '15': 'ice-prison', '18': 'blizzard' } };
    expect(validateSheet(gameData, water)).toEqual([]);
    expect(ids(water)).toEqual(expect.arrayContaining(['tide-lash', 'ice-prison', 'blizzard', 'rock-wall', 'quicksand', 'convergence']));
    // Two elements: wind to gliding, plus a first step in fire.
    const two = { ...base, talents: { '12': 'gust', '15': 'glide', '18': 'flame-lance' } };
    expect(validateSheet(gameData, two)).toEqual([]);
    expect(derive(gameData, two).abilities.find((a) => a.id === 'glide')?.effects[0]).toMatchObject({ kind: 'movement', mode: 'glide' });
    // Three elements is refused, in the picker and in validation.
    const twoStarted = { ...base, talents: { '12': 'gust', '15': 'flame-lance' } };
    expect(openOptions(gameData, twoStarted, tier(18)).map((o) => o.id).sort()).toEqual(['glide', 'scorch']);
    expect(validateSheet(gameData, { ...twoStarted, talents: { ...twoStarted.talents, '18': 'stone-skin' } }).join(' ')).toMatch(/not open/);
    // A deeper talent needs the one before it, and no talent is taken twice.
    expect(validateSheet(gameData, { ...base, talents: { '12': 'ice-prison' } }).join(' ')).toMatch(/not open/);
    expect(validateSheet(gameData, { ...base, talents: { '12': 'gust', '15': 'gust' } }).join(' ')).toMatch(/not open/);
  });

  it('Transfiguration: each race takes its own three forms at levels 10, 14 and 20', () => {
    const expected: Record<string, string[]> = {
      human: ['Warhound', 'Bear', 'Griffin'],
      elf: ['Stag', 'Great Owl', 'Elder Oak'],
      dwarf: ['Boar', 'Cave Bear', 'Stone Golem'],
      starborn: ['Star Lynx', 'Void Ray', 'Nebula Wyrm'],
      forgeborn: ['Scout Drone', 'Siege Walker', 'Titan Frame'],
      dragonblood: ['Drakeling', 'Wyvern', 'Elder Drake'],
      'dark-elf': ['Dusk Bat', 'Shadow Panther', 'Loom Spider'],
      orc: ['Ridge Wolf', 'Aurochs', 'Hill Troll'],
    };
    const seen = new Set<string>();
    for (const race of gameData.races) {
      const at = (xp: number) => {
        const sheet = wizard({ raceId: race.id, freeLean: race.freeLean ? ['int', 'vig'] : [], xp, specId: 'transfiguration' });
        expect(validateSheet(gameData, sheet)).toEqual([]);
        return derive(gameData, sheet).abilities.filter((a) => a.id.startsWith('shift-'));
      };
      expect(at(L10)).toHaveLength(1);
      expect(at(1300)).toHaveLength(2);
      const shifts = at(L20);
      expect(shifts.map((a) => a.name)).toEqual(expected[race.id]!.map((n) => `Shape of the ${n}`));
      for (const [i, shift] of shifts.entries()) {
        const effect = shift.effects[0]!;
        expect(effect.kind).toBe('transform');
        const form = effect.kind === 'transform' ? content.templates[effect.templateId] : undefined;
        expect(form?.name).toBe(expected[race.id]![i]);
        expect(form?.id.startsWith(FORM_PREFIX)).toBe(true);
        expect(form?.abilities.some((a) => a.id === 'own-shape')).toBe(true);
        seen.add(form!.id);
      }
    }
    expect(seen.size).toBe(24);
    expect(ids(wizard({ xp: 800 }))).not.toContain('shift-0');
  });

  it('Transfiguration: the hero changes shape in battle, fights as the beast and changes back', () => {
    const sheet = wizard({ xp: L10, specId: 'transfiguration' });
    const { content: c, opts } = buildBattle(content, gameData, mission, sheet);
    let s = createGame(mission, c, 'easy', 7, opts);
    const hero = () => s.units.find((u) => u.isHero)!;
    const ownHp = hero().maxHp;
    s = resolveTurn(c, s, [{ unitId: hero().id, path: [], abilityId: 'shift-0', targetId: hero().id }], []).state;
    expect(hero().templateId).toBe('form-warhound');
    expect(hero().maxHp).toBeGreaterThan(ownHp);
    expect(c.templates['form-warhound']!.maxHp).toBeGreaterThan(content.templates['form-warhound']!.maxHp); // scaled to level 10
    s = resolveTurn(c, s, [{ unitId: hero().id, path: [], abilityId: 'own-shape', targetId: hero().id }], []).state;
    expect(hero().templateId).toBe('hero');
    expect(hero().maxHp).toBe(ownHp);
    // Form talents change the form itself.
    const tough = buildBattle(content, gameData, mission, { ...sheet, xp: L20, talents: { '12': 'lasting-shape', '15': 'thick-hide' } });
    const plain = buildBattle(content, gameData, mission, { ...sheet, xp: L20 });
    expect(tough.content.templates['form-warhound']!.maxHp).toBeGreaterThan(plain.content.templates['form-warhound']!.maxHp);
    const shift = tough.content.templates['hero']!.abilities.find((a) => a.id === 'shift-0')!;
    expect(shift.effects[0]).toMatchObject({ turns: 5 });
  });

  it('Warrior gear: the base class and each specialisation keep their own limits', () => {
    expect(validateSheet(gameData, warrior())).toEqual([]);
    expect(validateSheet(gameData, warrior({ armour: 'plate' })).join(' ')).toMatch(/cannot wear plate/);
    expect(validateSheet(gameData, warrior({ weapon: 'staff' })).join(' ')).toMatch(/cannot wield/);

    // Tank: mail or plate, a one-handed weapon and a shield.
    const tank = warrior({ xp: L10, specId: 'tank' });
    expect(validateSheet(gameData, tank)).toEqual([]);
    expect(allowedGear(gameData, tank)).toMatchObject({ armour: ['mail', 'plate'], offhands: ['shield', 'large-shield'] });
    expect(validateSheet(gameData, { ...tank, weapon: 'greatsword', offhand: 'none' }).join(' ')).toMatch(/cannot wield/);
    expect(validateSheet(gameData, { ...tank, offhand: 'none' }).join(' ')).toMatch(/off hand/);

    // Berserker: two-handed weapons only.
    const berserker = warrior({ xp: L10, specId: 'berserker' });
    expect(validateSheet(gameData, berserker)).toEqual([]);
    for (const w of gameData.gear.weapons) {
      const errors = validateSheet(gameData, { ...berserker, weapon: w.id, offhand: 'none' });
      const twoHandedMelee = ['greatsword', 'greataxe', 'hammer', 'club', 'great-mace'].includes(w.id);
      expect(errors.length === 0).toBe(twoHandedMelee);
    }
    expect(validateSheet(gameData, { ...berserker, offhand: 'shield' }).length).toBeGreaterThan(0);

    // Soldier: two one-handed weapons, or one with a shield or a tome. Never an empty hand, never two hands on one weapon.
    const soldier = warrior({ xp: L10, specId: 'soldier' });
    expect(validateSheet(gameData, soldier)).toEqual([]);
    expect(validateSheet(gameData, { ...soldier, weapon: 'sword', offhand: 'dagger' })).toEqual([]);
    expect(validateSheet(gameData, { ...soldier, weapon: 'sword', offhand: 'tome' })).toEqual([]);
    expect(validateSheet(gameData, { ...soldier, weapon: 'sword', offhand: 'shield' })).toEqual([]);
    expect(validateSheet(gameData, { ...soldier, weapon: 'sword', offhand: 'none' }).length).toBeGreaterThan(0);
    expect(validateSheet(gameData, { ...soldier, weapon: 'greatsword', offhand: 'none' }).length).toBeGreaterThan(0);
    expect(validateSheet(gameData, { ...soldier, weapon: 'sword', offhand: 'large-shield' }).length).toBeGreaterThan(0);
  });

  it('Warrior specialisations differ in HP, damage and role as the brief sets out', () => {
    const tank = derive(gameData, warrior({ xp: L10, specId: 'tank' }));
    const berserker = derive(gameData, warrior({ xp: L10, specId: 'berserker' }));
    const soldier = derive(gameData, warrior({ xp: L10, specId: 'soldier' }));
    expect(tank.maxHp).toBeGreaterThan(soldier.maxHp);
    expect(soldier.maxHp).toBeGreaterThan(berserker.maxHp);
    expect(berserker.physMult).toBeGreaterThan(soldier.physMult);
    expect(soldier.physMult).toBeGreaterThan(tank.physMult);
    expect(tank.abilities.some((a) => a.effects.some((e) => e.kind === 'taunt'))).toBe(true);
    expect(berserker.abilities.some((a) => a.effects.some((e) => e.kind === 'movement' && e.mode === 'charge'))).toBe(true);
    expect(soldier.abilities.find((a) => a.id === 'twin-strike')?.effects).toHaveLength(2);
  });

  it('every build of every specialisation fights a full battle without breaking the rules', () => {
    const builds: Sheet[] = [];
    for (const cls of ['wizard', 'warrior']) {
      for (const spec of gameData.classes.find((c) => c.id === cls)!.specs ?? []) {
        for (const pick of [0, 1]) {
          let sheet: Sheet = cls === 'wizard' ? wizard({ xp: L20, specId: spec.id }) : warrior({ xp: L20, specId: spec.id });
          fitGear(gameData, sheet);
          // Take the first or the last open talent at every tier.
          for (let guard = 0; guard < 8; guard++) {
            const next = pendingTalents(gameData, sheet)[0];
            if (!next) break;
            const option = pick === 0 ? next.options[0] : next.options[next.options.length - 1];
            sheet = { ...sheet, talents: { ...sheet.talents, [String(next.level)]: option!.id } };
          }
          expect(validateSheet(gameData, sheet), `${cls} ${spec.id}`).toEqual([]);
          expect(pendingTalents(gameData, sheet)).toEqual([]);
          builds.push(sheet);
        }
      }
    }
    expect(builds).toHaveLength(12);
    for (const sheet of builds) {
      const { content: c, opts } = buildBattle(content, gameData, mission, sheet);
      for (const seed of [3, 11]) {
        let s = createGame(mission, c, 'hard', seed, opts);
        while (s.outcome === 'ongoing') {
          s = resolveTurn(c, s, planOrders(c, s, 'player', 'normal', 1), planOrders(c, s, 'enemy', 'hard')).state;
          for (const u of s.units) {
            expect(u.hp).toBeGreaterThanOrEqual(0);
            expect(u.hp).toBeLessThanOrEqual(u.maxHp);
          }
          const occupied = s.units.filter((u) => u.state === 'active').map((u) => `${u.pos.q},${u.pos.r}`);
          expect(new Set(occupied).size).toBe(occupied.length);
        }
        expect(['victory', 'defeat']).toContain(s.outcome);
      }
    }
  });
});
