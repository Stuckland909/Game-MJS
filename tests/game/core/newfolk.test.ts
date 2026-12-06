import { describe, expect, it } from 'vitest';
import personal from '../../../src/game/config/personal.json';
import { chronicler, content, gameData, missions, roster } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, quickStartSheet, validateSheet, type Sheet } from '../../../src/game/core/character';
import { createGame, resolveTurn } from '../../../src/game/core/game';

const hero = (raceId: string, over: Partial<Sheet> = {}): Sheet => ({ ...quickStartSheet('Mark'), raceId, freeLean: [], ...over });

describe('Dragonborne, Dark Elf and Orc', () => {
  const NEW = ['dragonborn', 'dark-elf', 'orc'];

  it('are races a commander can be, each with a trait, a beast and three forms that exist', () => {
    for (const id of NEW) {
      const race = gameData.races.find((r) => r.id === id)!;
      expect(race, id).toBeDefined();
      expect(validateSheet(gameData, hero(id)), id).toEqual([]);
      expect(race.trait.desc.length).toBeGreaterThan(10);
      expect(content.templates[race.beastId!], race.beast).toBeDefined();
      expect(race.formIds).toHaveLength(3);
      for (const [i, f] of race.formIds!.entries()) {
        const form = content.templates[f]!;
        expect(form.name).toBe(race.forms[i]);
        // Every form can change back.
        expect(form.abilities.some((a) => a.id === 'own-shape')).toBe(true);
      }
    }
  });

  it('give what their traits say: scales turn blows, a Dark Elf acts sooner, an Orc hits harder', () => {
    const human = derive(gameData, hero('human', { freeLean: ['int', 'vig'] }));
    const even = { str: 4, agi: 4, vig: 4, int: 4, spi: 4, pre: 4 };
    const plain = derive(gameData, hero('human', { stats: even, freeLean: ['int', 'vig'] }));
    expect(derive(gameData, hero('dragonborn')).defence).toBeCloseTo(human.defence + 0.05, 5);
    // Best of both: the scales the game was balanced on, and the breath the art brief proposed, once a battle.
    const breath = derive(gameData, hero('dragonborn')).abilities.find((a) => a.id === 'dragon-breath')!;
    expect(breath).toMatchObject({ charges: 1, range: 2, area: 1, target: 'enemy' });
    expect(breath.effects).toMatchObject([{ kind: 'damage', dtype: 'fire' }]);
    expect(human.abilities.some((a) => a.id === 'dragon-breath')).toBe(false);
    // One point of the Dark Elf's lean is Agility, and the trait adds one more step of initiative.
    expect(derive(gameData, hero('dark-elf', { stats: even })).initiative).toBeGreaterThan(plain.initiative);
    const orc = hero('orc', { classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, traits: ['hardy', 'fighting-fit'], backgroundId: 'soldier', armour: 'leather', weapon: 'sword', offhand: 'none' });
    const dwarf = { ...orc, raceId: 'dwarf' };
    expect(validateSheet(gameData, orc)).toEqual([]);
    const blow = (s: Sheet): number => derive(gameData, s).abilities.find((a) => a.effects.some((e) => e.kind === 'damage'))!.effects.find((e) => e.kind === 'damage')!.amount as number;
    // Orc and Dwarf lean the same way. The Orc's blow is the heavier one.
    expect(blow(orc)).toBeGreaterThanOrEqual(blow(dwarf));
  });

  it('never share a beast or a form with another race', () => {
    const beasts = gameData.races.map((r) => r.beastId);
    expect(new Set(beasts).size).toBe(beasts.length);
    const forms = gameData.races.flatMap((r) => r.formIds ?? []);
    expect(new Set(forms).size).toBe(forms.length);
  });
});

describe('Basher', () => {
  const basher = content.templates['basher']!;

  it('is a healer on the roster, with words that are Matt\'s own', () => {
    expect(roster.some((c) => c.id === 'basher' && c.personal)).toBe(true);
    expect(basher.role).toBe('healer');
    const words = personal.companions.find((c) => c.name === 'Basher');
    expect(words?.trait).toBeTruthy();
    expect(words?.about).toMatch(/Cornish/);
    expect(words?.about).toMatch(/gnome cleric/);
    expect(words?.about).toMatch(/Shih Tzus, Bandit and Sapphire/);
    expect(roster.find((c) => c.id === 'basher')?.people).toBe('Gnome');
  });

  it('heals, shields, and sets her two dogs on an enemy to hold it in place', () => {
    const kinds = (id: string): string[] => basher.abilities.find((a) => a.id === id)!.effects.map((e) => e.kind);
    expect(kinds('basher-proper-job')).toEqual(['heal']);
    expect(kinds('basher-dreckly')).toEqual(['shield']);
    expect(kinds('basher-dogs')).toEqual(['damage', 'root']);
    expect(basher.abilities.find((a) => a.id === 'basher-dogs')!.target).toBe('enemy');
    // Too mad to be frightened: her nerve does not break when others fall.
    expect(basher.passives).toContain('unaware');
  });

  it('gets a line from the Chronicler of three sentences at most', () => {
    const lines = chronicler.companions['basher']!;
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length).toBeLessThanOrEqual(3);
  });

  it('fights a whole battle in the party without breaking a rule', () => {
    const mission = missions[0]!;
    const sheet = quickStartSheet('Mark');
    const { content: c, opts } = buildBattle(content, gameData, mission, sheet, ['justine', 'ethan', 'basher']);
    let s = createGame(mission, c, 'easy', 4242, opts);
    expect(s.units.some((u) => u.name === 'Basher')).toBe(true);
    while (s.outcome === 'ongoing') {
      const r = resolveTurn(c, s, planOrders(c, s, 'player', 'normal', 1), planOrders(c, s, 'enemy', 'easy'));
      s = r.state;
    }
    expect(['victory', 'defeat']).toContain(s.outcome);
  });
});
