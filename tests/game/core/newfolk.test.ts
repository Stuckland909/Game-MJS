import { describe, expect, it } from 'vitest';
import personal from '../../../src/game/config/personal.json';
import { chronicler, content, gameData, missions, roster } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, kinOf, quickStartSheet, validateSheet, type GameData, type Sheet } from '../../../src/game/core/character';
import { createGame, initiative, resolveTurn } from '../../../src/game/core/game';

const hero = (raceId: string, over: Partial<Sheet> = {}): Sheet => ({ ...quickStartSheet('Mark'), raceId, freeLean: [], ...over });

describe('Dragonblood, Dark Elf and Orc', () => {
  const NEW = ['dragonblood', 'dark-elf', 'orc'];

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
    expect(derive(gameData, hero('dragonblood')).defence).toBeCloseTo(human.defence + 0.05, 5);
    // Best of both: the scales the game was balanced on, and the breath the art brief proposed, once a battle.
    const breath = derive(gameData, hero('dragonblood')).abilities.find((a) => a.id === 'dragon-breath')!;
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

describe('Light Step', () => {
  it('quickens a Dark Elf on the first turn of a battle and on no later turn', () => {
    const mission = missions[0]!;
    const built = (raceId: string) => {
      const { content: c, opts } = buildBattle(content, gameData, mission, hero(raceId), ['justine', 'ethan', 'basher']);
      const s = createGame(mission, c, 'normal', 7, opts);
      return { c, mark: s.units.find((u) => u.name === 'Mark')! };
    };
    const dark = built('dark-elf');
    expect(initiative(dark.c, dark.mark, 1)).toBe(initiative(dark.c, dark.mark, 2) + 1);
    expect(initiative(dark.c, dark.mark, 2)).toBe(initiative(dark.c, dark.mark));
    // The sheet shows no standing bonus: a Dark Elf and an Elf of the same build are as quick as each other.
    expect(derive(gameData, hero('dark-elf')).initiative).toBe(derive(gameData, hero('elf')).initiative);
    const elf = built('elf');
    expect(initiative(elf.c, elf.mark, 1)).toBe(initiative(elf.c, elf.mark, 2));
    expect(gameData.races.find((r) => r.id === 'dark-elf')!.trait.desc).toMatch(/^On the first turn of a battle, initiative \+1\./);
  });
});

describe('Kindred callings and the skill each people carries', () => {
  const classIds = gameData.classes.map((c) => c.id);

  it('gives every people a list of kindred callings that exist and a small edge in them', () => {
    for (const race of gameData.races) {
      const kin = race.kin!;
      expect(kin, race.id).toBeDefined();
      for (const c of kin.classes) expect(classIds, `${race.id} ${c}`).toContain(c);
      expect(new Set(kin.classes).size).toBe(kin.classes.length);
      // Small on purpose: a reason to choose, never a reason to feel forced.
      for (const [k, v] of Object.entries(kin.mods)) expect(Math.abs(v as number), `${race.id} ${k}`).toBeLessThanOrEqual(k === 'defence' ? 0.03 : 4);
      expect(kin.name.length).toBeGreaterThan(2);
      expect(kin.desc).toMatch(/\.$/);
    }
    // A Human is at home anywhere. Every other people takes to four or five callings.
    expect(gameData.races.find((r) => r.id === 'human')!.kin!.classes).toHaveLength(classIds.length);
    for (const race of gameData.races.filter((r) => r.id !== 'human')) expect([4, 5], race.id).toContain(race.kin!.classes.length);
  });

  it('gives every class at least two peoples besides the Human who take to it', () => {
    for (const c of classIds) {
      const folk = gameData.races.filter((r) => r.id !== 'human' && r.kin!.classes.includes(c));
      expect(folk.length, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('adds the edge to a hero of a kindred calling and to no other', () => {
    const without: GameData = { ...gameData, races: gameData.races.map((r) => ({ ...r, kin: undefined })) };
    const martial: Partial<Sheet> = { stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, traits: ['hardy', 'fighting-fit'], backgroundId: 'soldier', armour: 'leather', weapon: 'sword', offhand: 'none' };
    const dwarfWarrior = hero('dwarf', { ...martial, classId: 'warrior' });
    expect(validateSheet(gameData, dwarfWarrior)).toEqual([]);
    expect(kinOf(gameData.races.find((r) => r.id === 'dwarf'), 'warrior')?.name).toBe('Forge-hard');
    expect(derive(gameData, dwarfWarrior).defence).toBeCloseTo(derive(without, dwarfWarrior).defence + 0.03, 5);
    // A Dwarf Wizard is no kin of the forge, and gains nothing from it.
    const dwarfWizard = hero('dwarf');
    expect(kinOf(gameData.races.find((r) => r.id === 'dwarf'), 'wizard')).toBeUndefined();
    expect(derive(gameData, dwarfWizard).defence).toBeCloseTo(derive(without, dwarfWizard).defence, 5);
    // A Forgeborn Warrior is built for it: more HP.
    const forged = hero('forgeborn', { ...martial, classId: 'warrior' });
    expect(derive(gameData, forged).maxHp).toBeGreaterThan(derive(without, forged).maxHp);
    // A Human gains a little in any calling.
    expect(derive(gameData, hero('human', { freeLean: ['int', 'vig'] })).maxHp).toBeGreaterThanOrEqual(derive(without, hero('human', { freeLean: ['int', 'vig'] })).maxHp);
  });

  it('gives every people one skill of its own, used once a battle, that no other people and no class carries', () => {
    const ids = gameData.races.map((r) => r.trait.grants!.id);
    expect(new Set(ids).size).toBe(gameData.races.length);
    const classAbilities = new Set(gameData.classes.flatMap((c) => [...(c.abilities ?? []), ...(c.specs ?? []).flatMap((s) => s.abilities ?? [])].map((a) => a.ability.id)));
    for (const race of gameData.races) {
      const skill = race.trait.grants!;
      expect(skill.charges, race.id).toBe(1);
      expect(skill.desc, race.id).toMatch(/^Once a battle\./);
      expect(classAbilities.has(skill.id), skill.id).toBe(false);
      // The trait's own words name the skill, so the player reads of it where the people is chosen.
      expect(race.trait.desc, race.id).toContain(skill.name);
      const carried = derive(gameData, hero(race.id, race.freeLean ? { freeLean: ['int', 'vig'] } : {})).abilities.filter((a) => ids.includes(a.id));
      expect(carried.map((a) => a.id), race.id).toEqual([skill.id]);
    }
  });

  it('lets the skills do what they say in a battle', () => {
    const kinds = (id: string): string[] => gameData.races.find((r) => r.id === id)!.trait.grants!.effects.map((e) => e.kind);
    expect(kinds('human')).toEqual(['cleanse']);
    expect(kinds('elf')).toEqual(['haste']);
    expect(kinds('dwarf')).toEqual(['dr']);
    expect(kinds('starborn')).toEqual(['silence']);
    expect(kinds('forgeborn')).toEqual(['shield']);
    expect(kinds('dragonblood')).toEqual(['damage']);
    expect(kinds('dark-elf')).toEqual(['stealth']);
    expect(kinds('orc')).toEqual(['damage', 'knockback']);
  });
});
