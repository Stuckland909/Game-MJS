import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions, roster, tutorialMission } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { allowedGear, buildBattle, defaultParty, derive, fitGear, quickStartSheet, suggestedParty, validParty, validateSheet, type Sheet } from '../../../src/game/core/character';
import { beatLine, sentenceCount, variants } from '../../../src/game/core/chronicler';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { campaignBoard, classesOnBoard, missionBoard, parseScores, type ScoreEntry } from '../../../src/game/core/hall';
import { newProfile, recordResult } from '../../../src/game/core/save';
import { STYLE_TITLES, styleOf } from '../../../src/game/core/style';
import type { GameState } from '../../../src/game/core/types';

const mission = missions[0]!;
const L10 = 900;
const L20 = 1900;
const priest = (over: Partial<Sheet> = {}): Sheet => {
  const s: Sheet = { ...quickStartSheet('Mark'), classId: 'priest', stats: { str: 2, agi: 6, vig: 6, int: 6, spi: 8, pre: 6 }, freeLean: ['spi', 'vig'], ...over };
  fitGear(gameData, s);
  return { ...s, ...(over.armour ? { armour: over.armour } : {}) };
};
// Every people adds one skill of its own. These tests look at what the class gives.
const folk = new Set(gameData.races.map((r) => r.trait.grants?.id));
const ids = (s: Sheet): string[] => derive(gameData, s).abilities.map((a) => a.id).filter((id) => !folk.has(id));

describe('Priest', () => {
  it('is playable from level 1 with a heal, a cleanse and a holy attack', () => {
    expect(validateSheet(gameData, priest())).toEqual([]);
    expect(ids(priest())).toEqual(['smite', 'mend', 'purify']);
  });

  it('has three specialisations with talents at 12, 15 and 18', () => {
    const cls = gameData.classes.find((c) => c.id === 'priest')!;
    expect(cls.specs?.map((s) => s.id)).toEqual(['unholy', 'angelic', 'crusader']);
    for (const spec of cls.specs ?? []) expect((spec.talents ?? []).map((t) => t.level)).toEqual([12, 15, 18]);
  });

  it('Unholy wears cloth only and raises the dead at level 14', () => {
    const s = priest({ xp: L20, specId: 'unholy' });
    expect(allowedGear(gameData, s).armour).toEqual(['cloth']);
    expect(ids(s)).toEqual(expect.arrayContaining(['shadow-bolt', 'raise-the-dead', 'night-falls']));
    expect(content.templates['risen-soldier']).toBeDefined();
  });

  it('Angelic carries a staff only and heals more with no armour at all', () => {
    const clothed = priest({ xp: L10, specId: 'angelic', armour: 'cloth' });
    const bare = priest({ xp: L10, specId: 'angelic', armour: 'none' });
    expect(allowedGear(gameData, clothed).weapons).toEqual(['staff']);
    expect(validateSheet(gameData, bare)).toEqual([]);
    expect(derive(gameData, bare).healMult).toBeGreaterThan(derive(gameData, clothed).healMult);
  });

  it('Crusader wears mail, gains plate at level 15, carries a large shield and heals only itself', () => {
    const at10 = priest({ xp: L10, specId: 'crusader' });
    expect(allowedGear(gameData, at10).armour).toEqual(['mail']);
    expect(allowedGear(gameData, priest({ xp: 1400, specId: 'crusader' })).armour).toEqual(['mail', 'plate']);
    expect(at10.offhand).toBe('large-shield');
    expect(gameData.gear.weapons.find((w) => w.id === at10.weapon)?.hands).toBe(1);
    const abilities = derive(gameData, priest({ xp: L20, specId: 'crusader' })).abilities.filter((a) => !folk.has(a.id));
    expect(abilities.map((a) => a.id)).not.toContain('mend');
    const heals = abilities.filter((a) => a.effects.some((e) => e.kind === 'heal'));
    expect(heals.map((a) => a.target)).toEqual(['self']);
  });
});

describe('party of four', () => {
  it('offers a roster with one companion for each finished class, the family and Matt himself', () => {
    expect(roster.map((c) => c.id)).toEqual(['justine', 'ethan', 'matt', 'becks', 'izzee', 'kenny', 'basher', 'maren', 'osric', 'brannoc', 'sable', 'tamsin', 'garrow', 'nettle']);
    // Becks fights up close, Izzee heals and, as a dwarf, cannot be knocked back.
    expect(content.templates['becks']!.role).toBe('damage');
    expect(content.templates['izzee']!.role).toBe('healer');
    expect(content.templates['izzee']!.passives).toContain('stoneblood');
    for (const c of roster) expect(content.templates[c.templateId]).toBeDefined();
    const roles = new Set(roster.map((c) => content.templates[c.templateId]!.role));
    expect([...roles].sort()).toEqual(['damage', 'healer', 'tank']);
  });

  it('fields the chosen companions in the mission slots, and the mission party without a choice', () => {
    const sheet = quickStartSheet('Mark');
    const names = (party?: string[]): string[] => {
      const b = buildBattle(content, gameData, mission, sheet, party);
      return createGame(mission, b.content, 'easy', 1, b.opts).units.filter((u) => u.side === 'player').map((u) => u.name);
    };
    expect(names()).toEqual(['Mark', 'Jus', 'Ety', 'Kenny']);
    expect(names(['osric', 'maren', 'kenny'])).toEqual(['Mark', 'Osric', 'Maren', 'Kenny']);
    // A bad choice falls back to the mission's own party.
    expect(names(['osric', 'osric', 'kenny'])).toEqual(['Mark', 'Jus', 'Ety', 'Kenny']);
    expect(names(['hero', 'maren', 'kenny'])).toEqual(['Mark', 'Jus', 'Ety', 'Kenny']);
  });

  it('suggests a party that fits the hero, except where a mission keeps its own', () => {
    const warrior: Sheet = { ...quickStartSheet('Mark'), classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'soldier' };
    const m2 = missions[1]!;
    // Mission 1 keeps Jus, Ety and Kenny for every class.
    expect(suggestedParty(content, gameData, mission, warrior)).toEqual(['justine', 'ethan', 'kenny']);
    // Later a Warrior holds the line alone and brings a second spellcaster. The Wizard keeps the healer.
    expect(suggestedParty(content, gameData, m2, warrior)).toEqual(['justine', 'ethan', 'maren']);
    expect(suggestedParty(content, gameData, m2, quickStartSheet('Mark'))).toEqual(['justine', 'ethan', 'kenny']);
    expect(validParty(content, m2, suggestedParty(content, gameData, m2, warrior))).toBe(true);
  });

  it('grows each class on its own curve from level 2, and leaves level 1 alone', () => {
    const warrior: Sheet = { ...quickStartSheet('Mark'), classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'soldier' };
    fitGear(gameData, warrior);
    const cls = gameData.classes.find((c) => c.id === 'warrior')!;
    const plain = { ...gameData, classes: gameData.classes.map((c) => (c.id === 'warrior' ? { ...c, growth: undefined } : c)) };
    expect(derive(gameData, warrior).maxHp).toBe(derive(plain, warrior).maxHp);
    const veteran = { ...warrior, xp: 900 };
    if ((cls.growth?.hpPct ?? 0) > 0) expect(derive(gameData, veteran).maxHp).toBeGreaterThan(derive(plain, veteran).maxHp);
  });

  it('checks a party for size, repeats and unknown units', () => {
    expect(validParty(content, mission, defaultParty(mission))).toBe(true);
    expect(validParty(content, mission, ['justine', 'ethan'])).toBe(false);
    expect(validParty(content, mission, ['justine', 'ethan', 'nobody'])).toBe(false);
    expect(validParty(content, mission, ['justine', 'ethan', 'form-warhound'])).toBe(false);
  });
});

describe('tutorial', () => {
  it('is a practice battle outside the campaign that covers the four lessons', () => {
    expect(tutorialMission.practice).toBe(true);
    expect(missions.some((m) => m.id === tutorialMission.id)).toBe(false);
    const text = Object.values(tutorialMission.tutorial ?? {}).flat().join(' ').toLowerCase();
    for (const topic of ['sealed orders', 'abilities and cooldowns', 'threat', 'three roles', 'tank', 'healer']) expect(text).toContain(topic);
  });

  it('is won by a competent player well inside ten minutes of turns', () => {
    const b = buildBattle(content, gameData, tutorialMission, quickStartSheet('Mark'));
    let s = createGame(tutorialMission, b.content, 'easy', 20261210, b.opts);
    while (s.outcome === 'ongoing') s = resolveTurn(b.content, s, planOrders(b.content, s, 'player', 'normal', 1), planOrders(b.content, s, 'enemy', 'easy')).state;
    expect(s.outcome).toBe('victory');
    expect(s.turn - 1).toBeLessThanOrEqual(10);
  });
});

describe('the Chronicler', () => {
  const all: string[] = [
    ...Object.values(chronicler.beats).flatMap((b) => [...b.any, ...Object.values(b.class ?? {}).flat(), ...Object.values(b.race ?? {}).flat(), ...Object.values(b.style ?? {}).flat()]),
    ...Object.values(chronicler.wins).flat(),
    ...Object.values(chronicler.pattern),
    ...chronicler.loss,
    ...Object.values(chronicler.asides).flat(),
    ...Object.values(chronicler.companions).flat(),
    ...chronicler.simulated,
    chronicler.styleTitle,
    chronicler.letterHandover,
    chronicler.letterIntro,
  ];

  it('never speaks more than three sentences at once', () => {
    for (const line of all) expect(sentenceCount(line), line).toBeLessThanOrEqual(3);
  });

  it('uses only placeholders the game can fill, and never the barred term', () => {
    const known = ['name', 'race', 'class', 'title', 'from', 'count', 'style', 'mission'];
    for (const line of all) {
      for (const m of line.matchAll(/\{(\w+)\}/g)) expect(known).toContain(m[1]);
      expect(line.toLowerCase()).not.toContain('dungeon master');
    }
  });

  it('has a line for every fixed beat', () => {
    for (const beat of ['opening', 'missionStart', 'specChoice', 'finale']) expect(beatLine(chronicler, beat, {}).length).toBeGreaterThan(0);
  });

  it('picks the variant that fits the class and race', () => {
    const opening = chronicler.beats['opening']!;
    expect(beatLine(chronicler, 'opening', { classId: 'wizard', raceId: 'human' })).toBe(opening.any[0]);
    expect(beatLine(chronicler, 'opening', { classId: 'warrior', raceId: 'human' })).toBe(opening.class?.['warrior']?.[0]);
    expect(variants(opening, { classId: 'warrior', raceId: 'dwarf' })).toHaveLength(3);
    expect(beatLine(chronicler, 'specChoice', { classId: 'priest' })).toContain('Crusader');
  });

  it('has a word for every companion on the roster', () => {
    for (const c of roster) expect(chronicler.companions[c.id]?.length).toBeGreaterThan(0);
  });
});

describe("the Chronicler's memory", () => {
  const state = (over: Partial<GameState['stats']>, turn: number, enemies = 4): GameState =>
    ({
      outcome: 'victory',
      turn,
      maxTurns: 16,
      units: Array.from({ length: enemies }, () => ({ side: 'enemy' })),
      stats: { attacksOrdered: 0, attacksLanded: 0, attacksWasted: 0, playerLosses: 0, enemyFallen: 0, enemySurrendered: 0, damageTaken: 0, enemyAttacksWasted: 0, enemyAttacksLanded: 0, ...over },
    }) as unknown as GameState;

  it('tags a win by mercy, deception, boldness or patience', () => {
    expect(styleOf(state({ enemySurrendered: 2 }, 9))).toBe('mercy');
    expect(styleOf(state({ enemyAttacksWasted: 4, enemyAttacksLanded: 3 }, 9))).toBe('deception');
    expect(styleOf(state({}, 6))).toBe('boldness');
    expect(styleOf(state({}, 12))).toBe('patience');
    expect(styleOf(state({ playerLosses: 1 }, 12))).toBeUndefined();
    expect(styleOf({ ...state({}, 6), outcome: 'defeat' })).toBeUndefined();
  });

  it('awards a style title on the second win in that style', () => {
    const win = { missionId: mission.id, honour: mission.honour, won: true, total: 500, difficulty: 'easy' as const, turns: 5, style: 'boldness' as const };
    const first = recordResult(newProfile(quickStartSheet('Mark'), 1), win, 2);
    expect(first.profile.styles?.boldness).toBe(1);
    expect(first.xp.styleTitle).toBeUndefined();
    const second = recordResult(first.profile, win, 3);
    expect(second.xp.styleTitle).toBe(STYLE_TITLES.boldness);
    expect(second.profile.titles).toEqual(['the Prepared', 'the Bold']);
    expect(recordResult(second.profile, win, 4).xp.styleTitle).toBeUndefined();
  });
});

describe('Hall of Commanders', () => {
  const entry = (over: Partial<ScoreEntry>): ScoreEntry => ({ missionId: mission.id, difficulty: 'easy', total: 500, seed: 1, rulesVersion: 3, log: [], name: 'Mark', race: 'human', className: 'wizard', specialisation: null, level: 1, date: '2026-12-05T00:00:00.000Z', ...over });

  it('drops stored scores that fail the schema', () => {
    const good = entry({});
    expect(parseScores([good, { total: 'lots' }, null, { ...good, name: 'x'.repeat(200) }])).toEqual([good]);
    expect(parseScores('junk')).toEqual([]);
  });

  it('lists the best scores per mission, filtered by class', () => {
    const scores = [entry({ total: 400 }), entry({ total: 900, className: 'warrior', name: 'Brak' }), entry({ total: 700 })];
    expect(missionBoard(scores, mission.id).map((s) => s.total)).toEqual([900, 700, 400]);
    expect(missionBoard(scores, mission.id, 'wizard').map((s) => s.total)).toEqual([700, 400]);
    expect(classesOnBoard(scores)).toEqual(['warrior', 'wizard']);
  });

  it('adds up each commander\'s best score per mission for the campaign', () => {
    const scores = [entry({ total: 400 }), entry({ total: 700 }), entry({ total: 300, missionId: 'm2' }), entry({ total: 900, name: 'Brak', className: 'warrior' })];
    expect(campaignBoard(scores, [mission.id, 'm2'])).toEqual([
      { name: 'Mark', className: 'wizard', total: 1000, missions: 2 },
      { name: 'Brak', className: 'warrior', total: 900, missions: 1 },
    ]);
    expect(campaignBoard(scores, [mission.id, 'm2'], 'warrior')).toHaveLength(1);
  });
});
