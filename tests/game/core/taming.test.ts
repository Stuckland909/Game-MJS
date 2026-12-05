import { describe, expect, it } from 'vitest';
import { content, gameData, makeSkirmish, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { bondChoices, bondOf, buildBattle, canBond, DRAGON_TALENT, heroTemplate, suggestedParty, validateSheet, XP_PER_LEVEL, type Sheet } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { newProfile, profileSchema, tidyGear } from '../../../src/game/core/save';
import type { MissionData } from '../../../src/game/core/schemas';
import type { GameState, Order } from '../../../src/game/core/types';

const tamer = (level: number, race = 'human'): Sheet => ({ ...readyHero(gameData, 'ranger', level, 'Mark', 'naturalist'), raceId: race });
const speaker = (level: number): Sheet => {
  const s = tamer(level);
  return { ...s, talents: { ...s.talents, '18': DRAGON_TALENT } };
};

/** A plain field with one wild beast two hexes from the commander. */
function field(templateId: string, level: number, dragon = false): MissionData {
  const base = missions[0]!;
  const hero = base.party.find((p) => p.hero)!;
  const [c, r] = hero.at;
  const map = base.map.map((row) => row.replace(/[^.]/g, '.'));
  const spot: [number, number] = [c, r >= 2 ? r - 2 : r + 2];
  return { ...base, id: 'taming-test', map, wild: [{ templateId, at: spot, level, ...(dragon ? { dragon: true } : {}) }] };
}

function tameTurn(sheet: Sheet, mission: MissionData): { state: GameState; lines: string[] } {
  const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet), 10);
  const s = createGame(mission, built.content, 'normal', 11, built.opts);
  const hero = s.units.find((u) => u.side === 'player' && u.templateId === 'hero')!;
  const order: Order = { unitId: hero.id, path: [], abilityId: 'tame', targetHex: s.wild![0]!.pos };
  const out = resolveTurn(built.content, s, [order], []);
  return { state: out.state, lines: out.events.flatMap((e) => (e.t === 'fx' ? [e.fx as string] : [])) };
}

describe('beast and demon rosters', () => {
  it('every race has a starting beast that exists', () => {
    for (const race of gameData.races) {
      expect(race.beastId, race.id).toBeTruthy();
      expect(content.templates[race.beastId!], race.id).toBeDefined();
    }
    expect(new Set(gameData.races.map((r) => r.beastId)).size).toBe(gameData.races.length);
  });

  it('a Naturalist keeps the wolf at first, the beast of the race from level 10, and more with levels', () => {
    const elf = tamer(10, 'elf');
    const ids = bondChoices(gameData, elf).map((c) => c.id);
    expect(ids[0]).toBe('grey-wolf');
    expect(ids).toContain('sky-hawk');
    expect(bondOf(gameData, elf)).toBe('grey-wolf');
    expect(bondOf(gameData, { ...elf, bond: 'sky-hawk' })).toBe('sky-hawk');
    expect(heroTemplate(gameData, { ...elf, bond: 'sky-hawk' }).minion).toBe('sky-hawk');
    // Level gates the wild: a sabre cat asks level 14.
    expect(canBond(gameData, tamer(12), 'sabre-cat')).toBe(false);
    expect(canBond(gameData, tamer(14), 'sabre-cat')).toBe(true);
    expect(validateSheet(gameData, { ...tamer(12), bond: 'sabre-cat' }).length).toBeGreaterThan(0);
    expect(validateSheet(gameData, { ...tamer(14), bond: 'sabre-cat' })).toEqual([]);
    // A bond the sheet may not keep falls back to the first companion.
    expect(bondOf(gameData, { ...tamer(12), bond: 'sabre-cat' })).toBe('grey-wolf');
  });

  it('a dragon needs level 20 and the talent', () => {
    expect(canBond(gameData, tamer(20), 'young-drake')).toBe(tamer(20).talents['18'] === DRAGON_TALENT);
    expect(canBond(gameData, speaker(19), 'young-drake')).toBe(false);
    expect(canBond(gameData, speaker(20), 'young-drake')).toBe(true);
    expect(validateSheet(gameData, speaker(20))).toEqual([]);
  });

  it('a warlock binds stronger demons with levels, and other callings keep none', () => {
    const young = readyHero(gameData, 'warlock', 10, 'Mark');
    const first = bondOf(gameData, young)!;
    const later = bondChoices(gameData, young).filter((c) => c.kind === 'spec');
    expect(later.map((c) => c.level)).toEqual([14, 18]);
    for (const c of later) expect(content.templates[c.id], c.id).toBeDefined();
    expect(canBond(gameData, young, later[0]!.id)).toBe(false);
    const old = { ...young, xp: 17 * XP_PER_LEVEL, bond: later[1]!.id };
    expect(bondOf(gameData, old)).toBe(later[1]!.id);
    expect(bondOf(gameData, { ...old, xp: 13 * XP_PER_LEVEL })).toBe(first);
    // No warlock tames, and a wizard has no companion at all.
    expect(bondChoices(gameData, young).some((c) => c.kind === 'wild' || c.kind === 'race')).toBe(false);
    expect(bondChoices(gameData, readyHero(gameData, 'wizard', 12, 'Mark'))).toEqual([]);
  });

  it('the chosen companion takes the field beside the commander', () => {
    const sheet = { ...tamer(12, 'dwarf'), bond: 'tusked-boar' };
    const mission = missions[0]!;
    const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet), 12);
    const s = createGame(mission, built.content, 'normal', 3, built.opts);
    const hero = s.units.find((u) => u.side === 'player' && u.templateId === 'hero')!;
    const beasts = s.units.filter((u) => u.summonerId === hero.id);
    expect(beasts.map((u) => u.templateId)).toEqual(['tusked-boar']);
  });
});

describe('taming on the field', () => {
  it('a tamer of the right level wins the beast for the battle', () => {
    const { state, lines } = tameTurn(tamer(12), field('dire-wolf', 12));
    expect(lines).toContain('tame');
    expect(state.wild![0]!.tamedBy).toBe('player');
    const wolf = state.units.find((u) => u.templateId === 'dire-wolf')!;
    expect(wolf.side).toBe('player');
    expect(wolf.summonerId).toBe(state.units.find((u) => u.side === 'player' && u.templateId === 'hero')!.id);
  });

  it('a beast above the tamer will not answer, and a dragon wants the talent', () => {
    const low = tameTurn(tamer(11), field('dire-wolf', 12));
    expect(low.lines).toContain('untamed');
    expect(low.state.wild![0]!.tamedBy).toBeUndefined();
    expect(low.state.units.some((u) => u.templateId === 'dire-wolf')).toBe(false);
    const mute = tamer(20);
    if (mute.talents['18'] !== DRAGON_TALENT) expect(tameTurn(mute, field('young-drake', 20, true)).lines).toContain('untamed');
    expect(tameTurn(speaker(20), field('young-drake', 20, true)).lines).toContain('tame');
  });

  it('a beast is tamed once', () => {
    const mission = field('dire-wolf', 12);
    const sheet = tamer(14);
    const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet), 10);
    let s = createGame(mission, built.content, 'normal', 11, built.opts);
    const heroId = s.units.find((u) => u.side === 'player' && u.templateId === 'hero')!.id;
    const pos = s.wild![0]!.pos;
    for (let i = 0; i < 4 && s.outcome === 'ongoing'; i++) s = resolveTurn(built.content, s, [{ unitId: heroId, path: [], abilityId: 'tame', targetHex: pos }], []).state;
    expect(s.units.filter((u) => u.templateId === 'dire-wolf')).toHaveLength(1);
  });

  it('the captains tame a beast they can reach, and leave one they cannot keep', () => {
    const run = (sheet: Sheet): GameState => {
      const mission = field('dire-wolf', 12);
      const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet), 10);
      let s = createGame(mission, built.content, 'normal', 11, built.opts);
      for (let i = 0; i < 3 && s.outcome === 'ongoing'; i++) s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 1), []).state;
      return s;
    };
    expect(run(tamer(13)).wild![0]!.tamedBy).toBe('player');
    expect(run(tamer(10)).wild![0]!.tamedBy).toBeUndefined();
  });
});

describe('wild beasts on skirmish fields', () => {
  it('about half the fields hold one, on open ground between the lines, and the id rebuilds it', () => {
    let held = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const m = makeSkirmish(seed, 16);
      expect(m).toEqual(makeSkirmish(seed, 16));
      if (!m.wild) continue;
      held++;
      expect(m.wild).toHaveLength(1);
      const w = m.wild[0]!;
      expect(content.templates[w.templateId]).toBeDefined();
      expect(['.', 'f', 'h', ':'].includes(m.map[w.at[1]]![w.at[0]]!) || !'#~'.includes(m.map[w.at[1]]![w.at[0]]!)).toBe(true);
      expect(w.at[1]).toBeGreaterThanOrEqual(3);
      expect(w.at[1]).toBeLessThanOrEqual(5);
      expect([...m.party, ...m.enemies].some((u) => u.at[0] === w.at[0] && u.at[1] === w.at[1])).toBe(false);
      // Nothing far above the commander shows itself.
      expect(w.level).toBeLessThanOrEqual(20);
    }
    expect(held).toBeGreaterThan(40);
    expect(held).toBeLessThan(80);
    // A low commander meets no drake.
    for (let seed = 1; seed <= 120; seed++) expect(makeSkirmish(seed, 10).wild?.[0]?.templateId).not.toBe('young-drake');
  });

  it('a kept beast that was never tamed is dropped when the save is read', () => {
    const sheet = { ...tamer(14), bond: 'sabre-cat' };
    const stolen = tidyGear(gameData, newProfile(sheet, 1));
    expect(stolen.sheet.bond).toBeUndefined();
    const earned = tidyGear(gameData, { ...newProfile(sheet, 1), beasts: ['sabre-cat', 'no-such-beast'] });
    expect(earned.sheet.bond).toBe('sabre-cat');
    expect(earned.beasts).toEqual(['sabre-cat']);
    expect(profileSchema.safeParse(earned).success).toBe(true);
    // The beast of the race needs no taming.
    expect(tidyGear(gameData, newProfile({ ...tamer(10), bond: 'warhound' }, 1)).sheet.bond).toBe('warhound');
  });
});
