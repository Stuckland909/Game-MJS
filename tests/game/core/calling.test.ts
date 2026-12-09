import { describe, expect, it } from 'vitest';
import { artManifest, chronicler, content, gameData, missions, roster } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { applyCallings, callingSchema, callingSheet, callingsFor, callingsSchema, callingTitle, chosenTemplate, companionTraits, COMPANION_STRENGTH, mergeCallings, readyCalling, soundParty, specsOf, strengthOf, unchosen, validCalling, type Callings } from '../../../src/game/core/calling';
import { buildBattle, declaredSpec, followPath, heroTemplate, levelOf, quickStartSheet, suggestedParty, validateSheet, XP_PER_LEVEL } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { RULES_VERSION, createGame, resolveTurn } from '../../../src/game/core/game';
import type { ScoreEntry } from '../../../src/game/core/hall';
import { paintedChoices } from '../../../src/game/core/portraits';
import { confirmScore, encodeScore, fromSeat, toSeat, unpack, type PostDeps } from '../../../src/game/core/post';
import { decodeProfile, encodeProfile, newProfile, parseSlots } from '../../../src/game/core/save';
import { scoreBattle } from '../../../src/game/core/score';

const family = ['justine', 'ethan', 'matt', 'becks', 'izzee', 'kenny'];
const figures = paintedChoices(artManifest);
const all: Callings = {
  justine: { raceId: 'orc', classId: 'druid', look: 'druid', specId: 'shifter' },
  ethan: { raceId: 'dark-elf', classId: 'rogue', look: 'rogue', specId: 'assassin' },
  matt: { raceId: 'elf', classId: 'ranger', specId: 'scout' },
  becks: { raceId: 'dragonblood', classId: 'paladin', look: 'paladin', specId: 'protector' },
  izzee: { raceId: 'human', classId: 'monk', look: 'monk', specId: 'striker' },
  kenny: { raceId: 'human', classId: 'cleric', look: 'cleric', specId: 'mender' },
};

describe('who chooses', () => {
  it('is Jus, Ety, Matt, Becks, Izzee and Kenny, and the roster states no race or class for any of them', () => {
    expect(gameData.family?.map((f) => f.id)).toEqual(family);
    for (const c of roster.filter((x) => x.chooses)) {
      expect(c.raceId, c.id).toBeUndefined();
      expect(c.classId, c.id).toBeUndefined();
      expect(c.specId, c.id).toBeUndefined();
    }
    expect(roster.find((c) => c.id === 'basher')?.chooses).toBeFalsy();
  });

  it('counts everyone as yet to choose on a new save, and no one once all have picked', () => {
    expect(unchosen(gameData, undefined)).toEqual(family);
    expect(unchosen(gameData, { justine: all.justine! })).toEqual(family.slice(1));
    expect(unchosen(gameData, all)).toEqual([]);
    // A calling the game does not know counts as no choice.
    expect(unchosen(gameData, { ...all, kenny: { raceId: 'human', classId: 'bard' } })).toEqual(['kenny']);
    // A people and a class are not enough. The specialisation is chosen at the start too.
    expect(unchosen(gameData, { ...all, kenny: { raceId: 'human', classId: 'cleric' } })).toEqual(['kenny']);
    expect(readyCalling(gameData, { raceId: 'human', classId: 'cleric' })).toBe(false);
    expect(readyCalling(gameData, all.kenny)).toBe(true);
  });

  it('gives Matt a place in the company, with a gift he keeps and no trait or line written for him', () => {
    const def = gameData.family!.find((f) => f.id === 'matt')!;
    expect(def.gift?.ability).toBe('raise-the-ward');
    const built = chosenTemplate(gameData, content.templates['matt']!, def, all.matt!)!;
    expect(built.name).toBe('Matt');
    expect(built.abilities.map((a) => a.id)).toContain('matt-raise-the-ward');
    expect(chronicler.companions['matt']?.length).toBeGreaterThan(0);
  });
});

describe('a name, a specialisation and traits', () => {
  const def = gameData.family!.find((f) => f.id === 'justine')!;
  const base = content.templates['justine']!;

  it('fights under the name chosen and keeps the title and the gift', () => {
    const built = chosenTemplate(gameData, base, def, { ...all.justine!, name: 'Thorna' })!;
    expect(built.name).toBe('Thorna');
    expect(built.title).toBe(base.title);
    expect(built.abilities.map((a) => a.id)).toContain('justine-stand-behind-me');
    // A name is plain text: letters, digits, spaces and a few marks.
    for (const bad of ['<b>Jus</b>', 'a'.repeat(21), '', 'Jus & co', 'x\ny']) expect(callingSchema.safeParse({ ...all.justine!, name: bad }).success, bad).toBe(false);
    for (const good of ['Thorna', "O'Mara", 'Jean-Luc', 'Élan 2']) expect(callingSchema.safeParse({ ...all.justine!, name: good }).success, good).toBe(true);
  });

  it('takes only a specialisation its class offers, and says the calling in words', () => {
    expect(validCalling(gameData, { raceId: 'orc', classId: 'druid', specId: 'shifter' })).toBe(true);
    expect(validCalling(gameData, { raceId: 'orc', classId: 'druid', specId: 'arcane' })).toBe(false);
    expect(callingTitle(gameData, { raceId: 'orc', classId: 'druid', specId: 'grovekeeper' })).toBe('Orc Druid, Grovekeeper');
    expect(callingTitle(gameData, { raceId: 'dragonblood', classId: 'paladin' })).toBe('Dragonblood Paladin');
    for (const c of gameData.classes.filter((x) => x.available)) expect(specsOf(gameData, c.id).length, c.id).toBeGreaterThan(0);
  });

  it('leaves the fight as the class fights at level 1: the specialisation changes no number', () => {
    const plain = chosenTemplate(gameData, base, def, { raceId: 'orc', classId: 'druid' })!;
    const spec = chosenTemplate(gameData, base, def, { raceId: 'orc', classId: 'druid', specId: 'grovekeeper' })!;
    expect(spec).toEqual(plain);
  });

  it('takes two traits that touch the companion alone, and none of Mark\'s own', () => {
    const open = companionTraits(gameData).map((t) => t.id);
    expect(open).toEqual(expect.arrayContaining(['bold', 'hardy', 'cautious', 'night-owl', 'scholar', 'stubborn']));
    for (const no of ['silver-tongue', 'tinkerer', 'family-pride', 'unshakeable-doggedness', 'fighting-fit', 'mind-over-matter']) expect(open, no).not.toContain(no);
    const plain = chosenTemplate(gameData, base, def, all.justine!)!;
    const hardy = chosenTemplate(gameData, base, def, { ...all.justine!, traits: ['hardy', 'night-owl'] })!;
    expect(hardy.vision).toBeGreaterThanOrEqual(plain.vision);
    expect(hardy).not.toEqual(plain);
    for (const bad of [['hardy', 'hardy'], ['hardy', 'family-pride'], ['hardy', 'nope']]) expect(validCalling(gameData, { ...all.justine!, traits: bad }), bad.join()).toBe(false);
    expect(callingSchema.safeParse({ ...all.justine!, traits: ['hardy'] }).success).toBe(false);
  });
});

describe('a path declared at the start', () => {
  it('is kept on the commander and taken up at level 10', () => {
    const s = callingSheet(gameData, 'Mark', { raceId: 'human', classId: 'wizard', look: 'mark', specId: 'elemental' })!;
    expect(s.path).toBe('elemental');
    expect(s.specId).toBeUndefined();
    expect(declaredSpec(gameData, s)?.name).toBe('Elemental');
    expect(followPath(gameData, s)).toBe(s);
    const ten = followPath(gameData, { ...s, xp: 9 * XP_PER_LEVEL });
    expect(ten.specId).toBe('elemental');
    expect(validateSheet(gameData, ten)).toEqual([]);
    // A path the class does not offer is refused, and a spec already held is left alone.
    expect(validateSheet(gameData, { ...s, path: 'shifter' })).toContain('Unknown path.');
    const held = { ...ten, path: 'arcane' };
    expect(followPath(gameData, held).specId).toBe('elemental');
  });
});

describe('who chooses, continued', () => {
  it('lists the family in the order the brief names them', () => {
    expect(roster.filter((c) => c.chooses).map((c) => c.id)).toEqual(family);
  });
});

describe('a calling', () => {
  it('refuses anything that is not a short plain id', () => {
    expect(callingSchema.safeParse({ raceId: 'human', classId: 'wizard', look: 'mark' }).success).toBe(true);
    for (const bad of [{ raceId: 'Human', classId: 'wizard' }, { raceId: 'human' }, { raceId: 'human', classId: '<b>' }, { raceId: 'human', classId: 'wizard', look: 'a b' }, { raceId: 'x'.repeat(31), classId: 'wizard' }]) {
      expect(callingSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    const many = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`c${i}`, { raceId: 'human', classId: 'wizard' }]));
    expect(callingsSchema.safeParse(many).success).toBe(false);
  });

  it('is valid only for a race and a class the game holds', () => {
    expect(validCalling(gameData, { raceId: 'elf', classId: 'ranger' })).toBe(true);
    expect(validCalling(gameData, { raceId: 'gnome', classId: 'ranger' })).toBe(false);
    expect(validCalling(gameData, { raceId: 'elf', classId: 'bard' })).toBe(false);
  });

  it('makes a legal level 1 commander of every painted figure', () => {
    expect(figures.length).toBeGreaterThanOrEqual(14);
    for (const f of figures) {
      const sheet = callingSheet(gameData, 'Mark', f)!;
      expect(sheet, f.look).toBeDefined();
      expect(validateSheet(gameData, sheet), f.look).toEqual([]);
      expect(levelOf(sheet)).toBe(1);
      expect(sheet).toMatchObject({ name: 'Mark', raceId: f.raceId, classId: f.classId, look: f.look });
    }
  });
});

describe('the unit a companion fields', () => {
  it('has the opening kit of the class at a companion\'s strength, with the name, trait and gift kept', () => {
    for (const def of gameData.family!) {
      const base = content.templates[def.id]!;
      for (const f of figures) {
        const unit = chosenTemplate(gameData, base, def, f)!;
        const hero = heroTemplate(gameData, callingSheet(gameData, base.name, f)!);
        const tag = `${def.id} as ${f.look}`;
        expect(unit, tag).toBeDefined();
        expect(unit).toMatchObject({ id: base.id, name: base.name, title: base.title, shape: base.shape, role: hero.role });
        expect(unit.maxHp, tag).toBe(Math.max(1, Math.round(hero.maxHp * strengthOf(gameData, f.classId).hp)));
        expect(unit.abilities.slice(0, hero.abilities.length).map((a) => a.id), tag).toEqual(hero.abilities.map((a) => a.id));
        const gift = unit.abilities[unit.abilities.length - 1]!;
        expect(gift.id, tag).toBe(`${def.id}-${def.gift!.ability}`);
        expect(gift.name, tag).toBe(base.abilities.find((a) => a.id === def.gift!.ability)!.name);
        expect(new Set(unit.abilities.map((a) => a.id)).size, tag).toBe(unit.abilities.length);
      }
    }
  });

  it('has a tuned strength for every class a player can pick, within sane bounds', () => {
    for (const c of gameData.classes.filter((x) => x.available)) {
      const k = gameData.companionStrength?.[c.id];
      expect(k, c.id).toBeDefined();
      expect(k!, c.id).toBeGreaterThanOrEqual(0.5);
      expect(k!, c.id).toBeLessThanOrEqual(1.5);
      expect(strengthOf(gameData, c.id)).toEqual({ hp: k, damage: k });
    }
    expect(strengthOf(gameData, 'no-such-class')).toEqual({ hp: COMPANION_STRENGTH, damage: COMPANION_STRENGTH });
  });

  it('is stronger at a higher strength and the same kit otherwise', () => {
    const base = content.templates.justine!;
    const def = gameData.family!.find((f) => f.id === 'justine')!;
    const weak = chosenTemplate(gameData, base, def, all.kenny!, { hp: 0.6, damage: 0.6 })!;
    const strong = chosenTemplate(gameData, base, def, all.kenny!, { hp: 1.2, damage: 1.2 })!;
    expect(strong.maxHp).toBeGreaterThan(weak.maxHp);
    expect(strong.abilities.map((a) => a.id)).toEqual(weak.abilities.map((a) => a.id));
    // The gift is the companion's own and does not scale with the calling.
    expect(strong.abilities[strong.abilities.length - 1]).toEqual(weak.abilities[weak.abilities.length - 1]);
  });

  it('gives Ety the reach of his new weapon for the shot he keeps', () => {
    const base = content.templates.ethan!;
    const def = gameData.family!.find((f) => f.id === 'ethan')!;
    const melee = chosenTemplate(gameData, base, def, { raceId: 'human', classId: 'warrior' })!;
    const ranged = chosenTemplate(gameData, base, def, { raceId: 'elf', classId: 'ranger' })!;
    expect(melee.abilities[melee.abilities.length - 1]!.range).toBe(melee.abilities[0]!.range);
    expect(ranged.abilities[ranged.abilities.length - 1]!.range).toBe(ranged.abilities[0]!.range);
  });
});

describe('the units of a game', () => {
  it('are the ready-made units, untouched, while nothing is chosen', () => {
    expect(applyCallings(content, gameData, undefined)).toBe(content);
    expect(applyCallings(content, gameData, {})).toBe(content);
    expect(applyCallings(content, gameData, { maren: { raceId: 'orc', classId: 'druid' } })).toBe(content);
    expect(applyCallings(content, gameData, { kenny: { raceId: 'human', classId: 'bard' } })).toBe(content);
  });

  it('swap in each chosen companion and leave every other unit as it was', () => {
    const built = applyCallings(content, gameData, all);
    expect(built).not.toBe(content);
    for (const id of family) expect(built.templates[id], id).not.toEqual(content.templates[id]);
    for (const [id, t] of Object.entries(content.templates)) if (!family.includes(id)) expect(built.templates[id]).toBe(t);
    expect(built.templates.kenny!.role).toBe('healer');
    expect(built.items).toBe(content.items);
  });

  it('fight a whole battle with a chosen company and end it', () => {
    const base = applyCallings(content, gameData, all);
    const m = missions[1]!;
    const hero = readyHero(gameData, 'wizard', m.level, 'Mark');
    const built = buildBattle(base, gameData, m, hero, ['justine', 'ethan', 'kenny']);
    let s = createGame(m, built.content, 'easy', 4242, built.opts);
    expect(s.units.filter((u) => u.side === 'player').map((u) => u.name)).toEqual(['Mark', 'Jus', 'Ety', 'Kenny']);
    let turns = 0;
    while (s.outcome === 'ongoing' && turns++ < 80) s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal'), planOrders(built.content, s, 'enemy', 'easy')).state;
    expect(s.outcome).not.toBe('ongoing');
  });
});

describe('the party offered to a chosen company', () => {
  const pool = roster.map((c) => c.templateId);
  const wizard = readyHero(gameData, 'wizard', 1, 'Mark');
  const roles = (base: typeof content, party: string[]) => party.map((id) => base.templates[id]!.role);

  it('is the party as written while the ready-made units fill their old roles', () => {
    for (const m of missions) expect(soundParty(content, gameData, m, wizard, pool), m.id).toEqual(suggestedParty(content, gameData, m, wizard));
  });

  it('brings in the healer and the tank the company has, wherever they sit', () => {
    // Jus, Ety and Kenny all chose to deal damage. Becks holds the front and Izzee mends.
    const base = applyCallings(content, gameData, { justine: all.ethan!, ethan: all.izzee!, kenny: all.ethan!, becks: all.becks!, izzee: all.kenny!, matt: all.ethan! });
    const m = missions[0]!;
    expect(roles(base, suggestedParty(base, gameData, m, wizard))).toEqual(['damage', 'damage', 'damage']);
    const party = soundParty(base, gameData, m, wizard, pool);
    expect(party).toHaveLength(3);
    expect(new Set(party).size).toBe(3);
    expect(roles(base, party).sort()).toEqual(['damage', 'healer', 'tank']);
    expect(party).toContain('izzee');
    expect(party).toContain('becks');
  });

  it('turns to a ready-made companion where the family holds no healer, and never gives up the only tank', () => {
    const base = applyCallings(content, gameData, { justine: all.becks!, ethan: all.ethan!, kenny: all.ethan!, becks: all.ethan!, izzee: all.ethan!, matt: all.ethan! });
    const party = soundParty(base, gameData, missions[1]!, wizard, pool);
    expect(roles(base, party).sort()).toEqual(['damage', 'healer', 'tank']);
    expect(party).toContain('justine');
    expect(party).toContain('basher');
  });

  it('asks for no second healer when the commander mends', () => {
    const base = applyCallings(content, gameData, { justine: all.becks!, ethan: all.ethan!, kenny: all.ethan!, becks: all.ethan!, izzee: all.ethan!, matt: all.ethan! });
    const cleric = readyHero(gameData, 'cleric', 1, 'Mark');
    expect(roles(base, soundParty(base, gameData, missions[0]!, cleric, pool))).not.toContain('healer');
  });
});

describe('callings in shared play', () => {
  it('let the earlier seat win where two seats name one companion', () => {
    const a: Callings = { justine: all.justine! };
    const b: Callings = { justine: { raceId: 'human', classId: 'warrior' }, kenny: all.kenny! };
    expect(mergeCallings([a, b])).toEqual({ justine: all.justine, kenny: all.kenny });
    expect(mergeCallings([undefined, b])).toEqual(b);
    expect(mergeCallings([undefined, undefined])).toBeUndefined();
  });

  it('carry only the companions taken, to keep a code short', () => {
    expect(callingsFor(all, ['kenny', 'maren'])).toEqual({ kenny: all.kenny });
    expect(callingsFor(all, ['maren'])).toBeUndefined();
    expect(callingsFor(undefined, ['kenny'])).toBeUndefined();
  });

  it('survive a seat of a play by post game', () => {
    const d = { name: 'Mark', sheet: readyHero(gameData, 'wizard', 10, 'Mark'), party: ['kenny'], callings: { kenny: all.kenny! } };
    expect(fromSeat(toSeat(d))).toEqual(d);
    const plain = { name: 'Mark', sheet: d.sheet, party: ['maren'] };
    expect(fromSeat(toSeat(plain))).toEqual(plain);
  });

  it('travel in a score code, so another device fights the same battle with the same company', () => {
    const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
    const m = missions[0]!;
    const hero = readyHero(gameData, 'wizard', m.level, 'Mark');
    const party = ['justine', 'ethan', 'kenny'];
    const callings = callingsFor(all, party)!;
    const built = buildBattle(applyCallings(content, gameData, callings), gameData, m, hero, party);
    let entry: ScoreEntry | undefined;
    for (let seed = 1; seed < 60 && !entry; seed++) {
      let s = createGame(m, built.content, 'easy', seed * 7919, built.opts);
      while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 2), planOrders(built.content, s, 'enemy', 'easy')).state;
      if (s.outcome !== 'victory') continue;
      entry = {
        missionId: m.id, difficulty: 'easy', total: scoreBattle(m, s).total, seed: seed * 7919, rulesVersion: RULES_VERSION, log: s.log,
        name: hero.name, race: hero.raceId, className: hero.classId, specialisation: hero.specId ?? null, level: levelOf(hero), sheet: hero, party, callings,
        date: '2026-12-06T10:00:00.000Z',
      };
    }
    expect(entry).toBeDefined();
    const u = unpack(encodeScore(entry!)!);
    expect(u.ok).toBe(true);
    if (!u.ok) return;
    const check = confirmScore(deps, u.payload);
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.entry.total).toBe(entry!.total);
    expect(check.entry.callings).toEqual(callings);
    // The same orders with the callings struck out are another battle, and the code is refused.
    const forged = { ...(u.payload as Record<string, unknown>) };
    forged.y = { justine: { raceId: 'human', classId: 'warrior' }, ethan: callings.ethan, kenny: callings.kenny };
    expect(confirmScore(deps, forged).ok).toBe(false);
    forged.y = { justine: { raceId: 'human', classId: 'bard' } };
    expect(confirmScore(deps, forged).ok).toBe(false);
  });
});

describe('callings in a save', () => {
  const ids = missions.map((m) => m.id);
  const saved = () => ({ ...newProfile(quickStartSheet('Mark'), 1000), callings: all });

  it('round-trip through a save code and through stored slots', () => {
    const back = decodeProfile(gameData, ids, encodeProfile(saved()));
    expect(back).toEqual({ ok: true, profile: saved() });
    expect(parseSlots(gameData, { slots: [saved()], active: 0 }).slots[0]?.callings).toEqual(all);
  });

  it('drop a calling the game does not know, and a calling for anyone who does not choose', () => {
    const odd = { ...saved(), callings: { ...all, kenny: { raceId: 'human', classId: 'bard' }, basher: { raceId: 'orc', classId: 'druid' }, maren: { raceId: 'orc', classId: 'druid' } } };
    const kept = parseSlots(gameData, { slots: [odd], active: 0 }).slots[0]?.callings;
    expect(Object.keys(kept ?? {}).sort()).toEqual(['becks', 'ethan', 'izzee', 'justine', 'matt']);
  });

  it('refuse a save whose callings break the schema', () => {
    const bad = { ...saved(), callings: { kenny: { raceId: '<img>', classId: 'cleric' } } };
    expect(parseSlots(gameData, { slots: [bad], active: 0 }).slots[0]).toBeNull();
  });
});

describe('starters', () => {
  it('gives each of the six who choose a ready starter that stands', async () => {
    const { starterOf, withStarters, readyCalling, unchosen } = await import('../../../src/game/core/calling');
    const { gameData } = await import('../../../src/game/config');
    const ids = (gameData.family ?? []).map((f) => f.id);
    expect(ids).toHaveLength(6);
    for (const id of ids) expect(readyCalling(gameData, starterOf(gameData, id)), id).toBe(true);
    // A new save has nobody left to choose.
    expect(unchosen(gameData, withStarters(gameData, undefined))).toEqual([]);
  });

  it('keeps a choice already made, mends one with no path and replaces one that does not stand', async () => {
    const { withStarters, starterOf } = await import('../../../src/game/core/calling');
    const { gameData } = await import('../../../src/game/config');
    const out = withStarters(gameData, {
      justine: { raceId: 'orc', classId: 'druid', specId: 'shifter' },
      ethan: { raceId: 'elf', classId: 'ranger', look: 'jus' },
      kenny: { raceId: 'human', classId: 'bard' },
    })!;
    expect(out.justine).toEqual({ raceId: 'orc', classId: 'druid', specId: 'shifter' });
    expect(out.ethan).toMatchObject({ raceId: 'elf', classId: 'ranger', look: 'jus' });
    expect(out.ethan?.specId).toBeTruthy();
    expect(out.kenny).toEqual(starterOf(gameData, 'kenny'));
    expect(out.matt).toEqual(starterOf(gameData, 'matt'));
  });
});
