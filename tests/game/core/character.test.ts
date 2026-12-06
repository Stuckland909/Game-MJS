import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import {
  allowedGear,
  buildBattle,
  derive,
  heroTemplate,
  HERO_TEMPLATE_ID,
  levelOf,
  pendingTalents,
  quickStartSheet,
  sheetSchema,
  STAT_POINTS,
  pointsSpent,
  suggestedStats,
  validateSheet,
  type GameData,
  type Sheet,
} from '../../../src/game/core/character';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { unitTemplateSchema } from '../../../src/game/core/schemas';
import { abilityLine, creatorAction, newDraft } from '../../../src/game/ui/creator';

const base = (): Sheet => quickStartSheet('Mark');
const mission = missions[0]!;

describe('character sheet rules', () => {
  it('accepts the Quick start sheet and spends every point', () => {
    const sheet = base();
    expect(sheetSchema.safeParse(sheet).success).toBe(true);
    expect(validateSheet(gameData, sheet)).toEqual([]);
    expect(pointsSpent(sheet.stats)).toBe(STAT_POINTS);
  });

  it('enforces the Wizard armour limit: cloth or none, never leather, mail or plate', () => {
    expect(allowedGear(gameData, base()).armour).toEqual(['none', 'cloth']);
    for (const armour of ['leather', 'mail', 'plate']) {
      expect(validateSheet(gameData, { ...base(), armour }).join(' ')).toMatch(/cannot wear/);
    }
    expect(validateSheet(gameData, { ...base(), armour: 'none' })).toEqual([]);
  });

  it('enforces the Wizard weapon limit: staff or wand only', () => {
    const wizardWeapons = new Set(['staff', 'wand']);
    for (const w of gameData.gear.weapons) {
      const sheet = { ...base(), weapon: w.id, offhand: 'none' };
      const errors = validateSheet(gameData, sheet);
      if (wizardWeapons.has(w.id)) expect(errors).toEqual([]);
      else expect(errors.join(' ')).toMatch(/cannot wield/);
    }
  });

  it('enforces off-hand limits and two-handed weapons', () => {
    expect(validateSheet(gameData, { ...base(), weapon: 'wand', offhand: 'tome' })).toEqual([]);
    expect(validateSheet(gameData, { ...base(), weapon: 'wand', offhand: 'shield' }).join(' ')).toMatch(/off hand/);
    expect(validateSheet(gameData, { ...base(), weapon: 'staff', offhand: 'tome' }).join(' ')).toMatch(/two-handed/);
    expect(validateSheet(gameData, { ...base(), weapon: 'wand', offhand: 'wand' }).join(' ')).toMatch(/two weapons/);
  });

  it('honours specialisation limits, level gates and dual wielding', () => {
    // A stand-in class shaped like the brief's Crusader: mail from level 1, plate from level 15.
    const data: GameData = {
      ...gameData,
      classes: [
        ...gameData.classes,
        {
          id: 'test-knight', name: 'Test Knight', available: true, blurb: '', armour: ['mail'], weapons: ['sword', 'mace', 'dagger'], offhands: ['none', 'large-shield'],
          specs: [
            { id: 'crusader', name: 'Crusader', available: true, blurb: '', armour: ['mail', 'plate'], armourFromLevel: { plate: 15 }, weapons: ['sword', 'mace'], offhands: ['large-shield'] },
            { id: 'twin', name: 'Twin', available: true, blurb: '', dualWield: true },
          ],
        },
      ],
    };
    const knight = (over: Partial<Sheet>): Sheet => ({ ...base(), classId: 'test-knight', armour: 'mail', weapon: 'sword', offhand: 'large-shield', xp: 900, ...over });
    expect(validateSheet(data, knight({ specId: 'crusader' }))).toEqual([]);
    expect(validateSheet(data, knight({ specId: 'crusader', armour: 'plate' })).join(' ')).toMatch(/cannot wear plate/);
    expect(validateSheet(data, knight({ specId: 'crusader', armour: 'plate', xp: 1400 }))).toEqual([]);
    expect(validateSheet(data, knight({ specId: 'crusader', weapon: 'dagger' })).join(' ')).toMatch(/cannot wield/);
    expect(validateSheet(data, knight({ specId: 'crusader', offhand: 'none' })).join(' ')).toMatch(/off hand/);
    expect(validateSheet(data, knight({ specId: 'twin', offhand: 'dagger' }))).toEqual([]);
    expect(validateSheet(data, knight({ offhand: 'dagger' })).join(' ')).toMatch(/two weapons/);
    expect(validateSheet(data, knight({ specId: 'crusader', xp: 0 })).join(' ')).toMatch(/level 10/);
  });

  it('rejects overspent stats, repeated traits, locked classes and unknown ids', () => {
    expect(validateSheet(gameData, { ...base(), stats: { str: 8, agi: 8, vig: 8, int: 8, spi: 8, pre: 8 } }).join(' ')).toMatch(/Too many/);
    expect(validateSheet(gameData, { ...base(), stats: { ...base().stats, int: 9, str: 1 } }).join(' ')).toMatch(/between/);
    expect(validateSheet(gameData, { ...base(), traits: ['bold', 'bold'] }).join(' ')).toMatch(/two different/);
    const locked = { ...gameData, classes: gameData.classes.map((c) => (c.id === 'spellcaster' ? { ...c, available: false } : c)) };
    expect(validateSheet(locked, { ...base(), classId: 'spellcaster' }).join(' ')).toMatch(/not available/);
    expect(validateSheet(gameData, { ...base(), raceId: 'dragon' })).toEqual(['Unknown race.']);
    expect(validateSheet(gameData, { ...base(), raceId: 'elf' }).join(' ')).toMatch(/no free stat points/);
    expect(validateSheet(gameData, { ...base(), talents: { '3': 'far-sight' } }).join(' ')).toMatch(/not unlocked/);
  });

  it('offers twelve traits, four of them personal, each with a benefit and a cost', () => {
    expect(gameData.traits).toHaveLength(12);
    expect(gameData.traits.filter((t) => t.personal)).toHaveLength(4);
    for (const t of gameData.traits) {
      expect(t.benefit.text.length).toBeGreaterThan(0);
      expect(t.cost.text.length).toBeGreaterThan(0);
    }
    expect(gameData.races).toHaveLength(8);
    expect(gameData.classes).toHaveLength(15);
  });
});

describe('what the sheet changes in play', () => {
  it('makes every stat move a number the player sees', () => {
    const low = { ...base(), stats: { str: 4, agi: 4, vig: 4, int: 4, spi: 4, pre: 4 } };
    const d0 = derive(gameData, low);
    const up = (k: keyof Sheet['stats']) => derive(gameData, { ...low, stats: { ...low.stats, [k]: 8 } });
    expect(up('str').physMult).toBeGreaterThan(d0.physMult);
    expect(up('agi').initiative).toBeGreaterThan(d0.initiative);
    expect(up('vig').maxHp).toBeGreaterThan(d0.maxHp);
    expect(up('int').spellMult).toBeGreaterThan(d0.spellMult);
    expect(up('int').abilities[0]!.effects[0]).not.toEqual(d0.abilities[0]!.effects[0]);
    expect(up('spi').healMult).toBeGreaterThan(d0.healMult);
    expect(up('pre').companionMorale).toBeGreaterThan(d0.companionMorale);
    expect(up('pre').summonMult).toBeGreaterThan(d0.summonMult);
  });

  it('applies race lean, racial trait, traits, background and gear', () => {
    const human = derive(gameData, base());
    expect(human.stats.int).toBe(9);
    expect(human.passives).toContain('resolve');
    expect(human.passives).toContain('dogged');
    const elf = derive(gameData, { ...base(), raceId: 'elf', freeLean: [] });
    expect(elf.vision).toBe(human.vision + 1);
    const unarmoured = derive(gameData, { ...base(), armour: 'none' });
    expect(unarmoured.defence).toBeLessThan(human.defence);
    expect(unarmoured.initiative).toBe(human.initiative + 1);
    const envoy = derive(gameData, { ...base(), backgroundId: 'envoy' });
    expect(envoy.enemyMorale).toBe(-1);
    const tinkerer = derive(gameData, { ...base(), traits: ['tinkerer', 'bold'] });
    expect(tinkerer.startItems).toEqual(['potion']);
  });

  it('grows with level and unlocks talents at 3, 6 and 9', () => {
    const l1 = derive(gameData, base());
    const l4 = derive(gameData, { ...base(), xp: 300 });
    expect(levelOf({ xp: 300 })).toBe(4);
    expect(levelOf({ xp: 99999 })).toBe(20);
    expect(l4.maxHp).toBeGreaterThan(l1.maxHp);
    expect(l4.abilities[0]!.effects[0]).not.toEqual(l1.abilities[0]!.effects[0]);
    expect(pendingTalents(gameData, { ...base(), xp: 300 }).map((t) => t.level)).toEqual([3]);
    expect(pendingTalents(gameData, { ...base(), xp: 900 }).map((t) => t.level)).toEqual([3, 6, 9]);
    const far = derive(gameData, { ...base(), xp: 300, talents: { '3': 'far-sight' } });
    expect(far.abilities.find((a) => a.id === 'arcane-bolt')?.range).toBe(4);
    const shielded = derive(gameData, { ...base(), xp: 900, talents: { '9': 'mana-shield' } });
    expect(shielded.abilities.some((a) => a.id === 'mana-shield')).toBe(true);
  });

  it('builds a legal hero template and a battle that plays', () => {
    const t = heroTemplate(gameData, base());
    expect(unitTemplateSchema.safeParse(t).success).toBe(true);
    expect(t.name).toBe('Mark');
    const { content: c, opts } = buildBattle(content, gameData, mission, { ...base(), traits: ['tinkerer', 'silver-tongue'] });
    const game = createGame(mission, c, 'normal', 42, opts);
    const hero = game.units.find((u) => u.isHero)!;
    expect(hero.templateId).toBe(HERO_TEMPLATE_ID);
    expect(hero.items).toEqual(['potion']);
    expect(game.units.filter((u) => u.side === 'enemy').every((u) => u.morale === 8)).toBe(true);
    expect(game.units.filter((u) => u.side === 'player' && !u.isHero).every((u) => u.morale === 12)).toBe(true);
    const next = resolveTurn(c, game, [], []);
    expect(next.state.turn).toBe(2);
  });
});

describe('choosing a specialisation', () => {
  it('keeps the armour already worn and stays legal', async () => {
    const { takeSpec, fitGear } = await import('../../../src/game/core/character');
    const warrior: Sheet = { ...quickStartSheet('Mark'), classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], xp: 900 };
    fitGear(gameData, warrior);
    expect(warrior.armour).toBe('mail');
    const tank = takeSpec(gameData, warrior, 'tank');
    expect(tank.specId).toBe('tank');
    expect(tank.armour).toBe('mail');
    expect(allowedGear(gameData, tank).armour).toContain('plate');
    expect(validateSheet(gameData, tank)).toEqual([]);
    // The sheet given is left as it was.
    expect(warrior.specId).toBeUndefined();
  });
});

describe('the creator fits a new commander to the class', () => {
  it('offers a spread for every class that spends every point and is legal', () => {
    for (const c of gameData.classes) {
      const stats = suggestedStats(c.id);
      expect(pointsSpent(stats), c.id).toBe(STAT_POINTS);
      expect(validateSheet(gameData, { ...base(), stats }).join(' '), c.id).not.toMatch(/Too many|between/);
    }
    expect(suggestedStats('monk').str).toBeGreaterThan(suggestedStats('monk').int);
    expect(suggestedStats('cleric').spi).toBe(8);
  });

  it('gives a Monk strength and bare hands, and leaves a spread the player has touched alone', () => {
    const d = newDraft(0, 'Mark');
    creatorAction(d, 'cr-class', { id: 'monk' });
    expect(d.sheet.stats.str).toBe(8);
    expect(d.sheet.weapon).toBe('fists');
    expect(d.sheet.armour).toBe('none');
    expect(validateSheet(gameData, d.sheet)).toEqual([]);
    creatorAction(d, 'cr-stat', { id: 'str', dir: 'down' });
    creatorAction(d, 'cr-class', { id: 'cleric' });
    expect(d.sheet.stats.str).toBe(7);
    expect(validateSheet(gameData, d.sheet)).toEqual([]);
  });

  it('counts three like blows as three', () => {
    const hit = { kind: 'damage' as const, amount: 4, dtype: 'physical' as const };
    const line = abilityLine({ id: 'x', name: 'X', desc: '', target: 'enemy', range: 1, cooldown: 2, effects: [hit, hit, hit] });
    expect(line).toMatch(/4 physical damage 3 times/);
    expect(abilityLine({ id: 'x', name: 'X', desc: '', target: 'enemy', range: 1, cooldown: 2, effects: [hit, hit] })).toMatch(/twice/);
  });
});
