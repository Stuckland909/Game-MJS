import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions } from '../../../src/game/config';
import { callingSheet, castCommander, fixedCalling, starterOf, specsOf, validCalling, type SeatCalling } from '../../../src/game/core/calling';
import { heroTemplate } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { RULES_VERSION } from '../../../src/game/core/game';
import { fromSeat, pack, postBattle, readPostGame, replayPost, toSeat, type PostDeps, type PostGame, unpack } from '../../../src/game/core/post';
import { duelMission } from '../../../src/game/config';
import { levelOf } from '../../../src/game/core/character';
import type { Duellist } from '../../../src/game/core/duel';
import { claimWarband, packWarband, readWarband, startWarband, warbandBattle, seatTemplateId, type WarbandGame, type WarbandSeat } from '../../../src/game/core/warband';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const m1 = missions[0]!;

const starter = (id: string): SeatCalling => {
  const s = starterOf(gameData, id)!;
  return { raceId: s.raceId, classId: s.classId, ...(s.look ? { look: s.look } : {}), ...(s.specId ? { specId: s.specId } : {}) };
};
/** One of the family in a seat, under the calling given. */
const castSeat = (id: string, k: SeatCalling = starter(id), p: string[] = []): WarbandSeat => {
  const name = content.templates[id]!.name;
  return { n: name, sh: callingSheet(gameData, name, k, m1.level)!, p, c: { id, k } };
};
const ready = (name: string, classId: string, p: string[] = []): WarbandSeat => ({ n: name, sh: readyHero(gameData, classId, m1.level, name), p });
const game = (seats: WarbandSeat[]): WarbandGame => {
  let g = startWarband({ id: 'abcd2345', seed: 31, mission: m1.id, difficulty: 'easy', names: seats.map((s) => s.n), host: seats[0]! });
  for (let i = 1; i < seats.length; i++) g = claimWarband(g, i, seats[i]!);
  return g;
};
/** The game as another device reads it from the code. */
const posted = (g: WarbandGame): ReturnType<typeof readWarband> => {
  const u = unpack(packWarband(g));
  if (!u.ok) throw new Error(u.error);
  return readWarband(deps, u.payload);
};

describe('one of the family in a commander seat', () => {
  it('confirms on another device, under the starter and under a calling the player chose', () => {
    expect(posted(game([ready('Mark', 'wizard'), castSeat('becks'), castSeat('izzee'), castSeat('kenny')])).ok).toBe(true);
    const path = specsOf(gameData, 'paladin')[0]!.id;
    const chosen: SeatCalling = { raceId: 'dwarf', classId: 'paladin', specId: path, gender: 'f' };
    const read = posted(game([ready('Mark', 'wizard', ['ethan']), castSeat('becks', chosen, ['justine'])]));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.game.pl[1]?.c).toEqual({ id: 'becks', k: chosen });
  });

  it('refuses the same code with the calling changed', () => {
    const g = game([ready('Mark', 'wizard', ['ethan']), castSeat('becks', starter('becks'), ['justine'])]);
    const path = specsOf(gameData, 'wizard')[0]!.id;
    const forged: WarbandGame = { ...g, pl: [g.pl[0]!, { ...g.pl[1]!, c: { id: 'becks', k: { raceId: 'elf', classId: 'wizard', specId: path } } }] };
    const read = posted(forged);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.error).toContain('Becks in that code is not the commander the calling makes');
    // The commander changed and the calling left alone is refused the same way.
    const swapped: WarbandGame = { ...g, pl: [g.pl[0]!, { ...g.pl[1]!, sh: readyHero(gameData, 'wizard', m1.level, 'Becks') }] };
    expect(posted(swapped).ok).toBe(false);
  });

  it('refuses a seat that claims to be one of the family under another name, or a person the game does not hold', () => {
    const g = game([ready('Mark', 'wizard', ['ethan']), castSeat('becks', starter('becks'), ['justine'])]);
    const renamed: WarbandGame = { ...g, nm: ['Mark', 'Rebecca'], pl: [g.pl[0]!, { ...g.pl[1]!, n: 'Rebecca', sh: { ...g.pl[1]!.sh, name: 'Rebecca' } }] };
    expect(posted(renamed).ok).toBe(false);
    const stranger: WarbandGame = { ...g, pl: [g.pl[0]!, { ...g.pl[1]!, c: { id: 'basher', k: starter('becks') } }] };
    expect(posted(stranger).ok).toBe(false);
  });

  it('holds one of each: a commander is not also a companion, and the refusal names them', () => {
    const read = posted(game([ready('Mark', 'wizard', ['becks']), castSeat('becks', starter('becks'), ['justine'])]));
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.error).toBe('Becks is in that game twice: once as a commander and once as a companion.');
    // The same holds where the commander is a saved one who carries the name.
    const named = posted(game([ready('Becks', 'wizard', ['ethan']), ready('Mark', 'warrior', ['becks'])]));
    expect(named.ok).toBe(false);
    if (!named.ok) expect(named.error).toContain('Becks is in that game twice');
  });

  it('refuses two seats that sit as the same person', () => {
    const g = game([ready('Mark', 'wizard'), castSeat('becks'), castSeat('izzee'), castSeat('kenny')]);
    const twice: WarbandGame = { ...g, nm: ['Mark', 'Becks', 'Izzee', 'Becks'], pl: [g.pl[0]!, g.pl[1]!, g.pl[2]!, g.pl[1]!] };
    expect(posted(twice).ok).toBe(false);
  });
});

describe('the commander a cast seat fields', () => {
  for (const f of gameData.family ?? []) {
    it(`${content.templates[f.id]!.name} keeps the title, the token and the gift`, () => {
      const unit = content.templates[f.id]!;
      const sheet = callingSheet(gameData, unit.name, starter(f.id), 6)!;
      const hero = heroTemplate(gameData, sheet);
      const made = castCommander(gameData, content, f.id, sheet);
      expect(made.name).toBe(unit.name);
      expect(made.title).toBe(unit.title);
      expect(made.shape).toBe(unit.shape);
      // The calling's own kit stands whole, and the gift is one more ability on top of it.
      expect(made.abilities.slice(0, hero.abilities.length).map((a) => a.id)).toEqual(hero.abilities.map((a) => a.id));
      const gift = made.abilities.find((a) => a.id === `${f.id}-${f.gift!.ability}`);
      expect(gift, 'the gift').toBeTruthy();
      expect(made.abilities.length).toBe(hero.abilities.length + 1);
      // A commander's strength, not a companion's.
      expect(made.maxHp).toBe(hero.maxHp);
    });
  }

  it('stands in the battle under the seat it took', () => {
    const g = game([ready('Mark', 'wizard', ['ethan']), castSeat('becks', starter('becks'), ['justine'])]);
    const battle = warbandBattle(deps, g)!;
    const becks = battle.content.templates[seatTemplateId(1)]!;
    expect(becks.name).toBe('Becks');
    expect(becks.title).toBe('Shieldmaiden');
    expect(becks.abilities.some((a) => a.id === 'becks-shield-charge')).toBe(true);
    expect(battle.opts.party?.filter((p) => p.name === 'Becks').length).toBe(1);
  });
});

describe('one of the family as the commander in a duel or co-op by post', () => {
  /** A player who sits as one of the family, as the setup page makes them. */
  const castPlayer = (id: string, level: number, party: string[], k: SeatCalling = starter(id)): Duellist => {
    const name = content.templates[id]!.name;
    const sheet = callingSheet(gameData, name, k, level)!;
    return { name, sheet, party, cast: { id, k }, hero: castCommander(gameData, content, id, sheet) };
  };
  const mark = (level: number, party: string[]): Duellist => ({ name: 'Mark', sheet: readyHero(gameData, 'wizard', level, 'Mark'), party });
  const sent = (g: PostGame): ReturnType<typeof readPostGame> => {
    const u = unpack(pack(g));
    if (!u.ok) throw new Error(u.error);
    return readPostGame(deps, u.payload);
  };

  it('co-op: the code confirms on the other device, which fields the same commander with the title and the gift', () => {
    const becks = castPlayer('becks', m1.level, ['justine']);
    const g: PostGame = { k: 'c', r: RULES_VERSION, s: 99, m: m1.id, d: 'easy', pl: [toSeat(mark(m1.level, ['kenny'])), toSeat(becks)], l: [], f: 1 };
    const read = sent(g);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(fromSeat(read.game.pl[1]!, deps).hero).toEqual(becks.hero);
    const b = postBattle(deps, duelMission, read.game)!;
    const start = replayPost(b, read.game).state;
    const unit = start.units.find((u) => u.name === 'Becks')!;
    expect(unit.isHero).toBe(true);
    expect(b.content.templates[unit.templateId]!.title).toBe('Shieldmaiden');
    expect(b.content.templates[unit.templateId]!.abilities.some((a) => a.id === 'becks-shield-charge')).toBe(true);
    expect(start.units.filter((u) => u.name === 'Becks').length).toBe(1);
  });

  it('co-op: refuses a changed calling, the same person as a commander and a companion, and the same person twice', () => {
    const becks = castPlayer('becks', m1.level, ['justine']);
    const base: PostGame = { k: 'c', r: RULES_VERSION, s: 99, m: m1.id, d: 'easy', pl: [toSeat(mark(m1.level, ['kenny'])), toSeat(becks)], l: [], f: 1 };
    const forged = sent({ ...base, pl: [base.pl[0]!, { ...base.pl[1]!, c: { id: 'becks', k: { raceId: 'elf', classId: 'wizard', specId: specsOf(gameData, 'wizard')[0]!.id } } }] });
    expect(forged.ok).toBe(false);
    if (!forged.ok) expect(forged.error).toContain('Becks in that code is not the commander the calling makes');
    // The mission sets the level in co-op: a family commander from a higher level is not the one the calling makes here.
    expect(sent({ ...base, pl: [base.pl[0]!, toSeat(castPlayer('becks', m1.level + 5, ['justine']))] }).ok).toBe(false);
    const both = sent({ ...base, pl: [toSeat(mark(m1.level, ['becks'])), base.pl[1]!] });
    expect(both.ok).toBe(false);
    if (!both.ok) expect(both.error).toBe('Becks is in that game twice: once as a commander and once as a companion.');
    const twice = sent({ ...base, pl: [toSeat(castPlayer('becks', m1.level, ['kenny'])), base.pl[1]!] });
    expect(twice.ok).toBe(false);
    if (!twice.ok) expect(twice.error).toContain('Becks is in that game twice');
  });

  it('a duel: takes a family commander at the level the sheet shows, on either side, and refuses a changed calling', () => {
    const becks = castPlayer('becks', 10, ['justine', 'ethan', 'kenny']);
    const izzee = castPlayer('izzee', 10, ['matt', 'kenny', 'maren']);
    const g: PostGame = { k: 'd', r: RULES_VERSION, s: 4242, pl: [toSeat(becks), toSeat(izzee)], l: [], f: 1 };
    const read = sent(g);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(levelOf(read.game.pl[0]!.sh)).toBe(10);
    const b = postBattle(deps, duelMission, read.game)!;
    const start = replayPost(b, read.game).state;
    const heroes = start.units.filter((u) => u.isHero);
    expect(heroes.map((u) => u.name).sort()).toEqual(['Becks', 'Izzee']);
    for (const u of heroes) expect(b.content.templates[u.templateId]!.abilities.some((a) => a.id.startsWith(`${u.name.toLowerCase()}-`))).toBe(true);
    // Two sides: the other player's Becks may stand across the field, but not in her own party.
    expect(sent({ ...g, pl: [toSeat(becks), toSeat({ ...izzee, party: ['becks', 'kenny', 'maren'] })] }).ok).toBe(true);
    const own = sent({ ...g, pl: [toSeat({ ...becks, party: ['becks', 'ethan', 'kenny'] }), toSeat(izzee)] });
    expect(own.ok).toBe(false);
    if (!own.ok) expect(own.error).toContain('Becks is in that game twice');
    expect(sent({ ...g, pl: [{ ...toSeat(becks), sh: readyHero(gameData, 'wizard', 10, 'Becks') }, toSeat(izzee)] }).ok).toBe(false);
  });
});

describe('Basher commands as the Gnome Cleric she is', () => {
  const k = fixedCalling(gameData, 'basher')!;
  const seat = (level: number, p: string[] = [], calling: SeatCalling = k): WarbandSeat => ({ n: 'Basher', sh: callingSheet(gameData, 'Basher', k, level, true)!, p, c: { id: 'basher', k: calling } });

  it('the rules hold a Gnome people that no player can pick', () => {
    expect(gameData.races.some((r) => r.id === 'gnome')).toBe(false);
    expect(gameData.reservedRaces?.map((r) => r.id)).toEqual(['gnome']);
    expect(k).toEqual({ raceId: 'gnome', classId: 'cleric', specId: 'war-chaplain' });
    // A calling for one of the six cannot name it, and nor can a sheet made the ordinary way.
    expect(validCalling(gameData, { raceId: 'gnome', classId: 'cleric', specId: 'war-chaplain' })).toBe(false);
    expect(callingSheet(gameData, 'Becks', k, 1)).toBeUndefined();
    // The trait and the kindred edge are small and both are on the healing side.
    const gnome = gameData.reservedRaces![0]!;
    expect(gnome.trait.grants?.charges).toBe(1);
    expect(gnome.kin?.classes).toContain('cleric');
  });

  it('her commander is a War Chaplain at full strength with her title, her token, her dogs and her own nature', () => {
    for (const level of [1, 6, 12, 20]) {
      const sheet = callingSheet(gameData, 'Basher', k, level, true)!;
      const plain = heroTemplate(gameData, sheet);
      const made = castCommander(gameData, content, 'basher', sheet);
      expect(made.name).toBe('Basher');
      expect(made.title).toBe('Proper Mad');
      expect(made.shape).toBe('circle');
      expect(made.maxHp).toBe(plain.maxHp);
      expect(made.abilities.some((a) => a.id === 'basher-basher-dogs')).toBe(true);
      expect(made.abilities.length).toBe(plain.abilities.length + 1);
      expect(made.passives).toEqual(expect.arrayContaining(['unaware', 'yappers']));
      // The path opens at level 10, as it does for any Cleric.
      expect(made.abilities.some((a) => a.id === 'sunburst')).toBe(level >= 10);
    }
  });

  it('a warband code with her in a seat confirms, and one that changes her calling or her commander is refused', () => {
    const g = game([ready('Mark', 'wizard', ['ethan']), seat(m1.level, ['justine'])]);
    const read = posted(g);
    expect(read.ok).toBe(true);
    const battle = warbandBattle(deps, g)!;
    expect(battle.content.templates[seatTemplateId(1)]!.title).toBe('Proper Mad');
    // Nobody chooses for her: any other calling is refused, and so is a calling with anything added.
    for (const other of [{ raceId: 'human', classId: 'cleric', specId: 'war-chaplain' }, { raceId: 'gnome', classId: 'cleric', specId: 'mender' }, { ...k, gender: 'f' as const }]) {
      const forged = posted({ ...g, pl: [g.pl[0]!, { ...g.pl[1]!, c: { id: 'basher', k: other } }] });
      expect(forged.ok, JSON.stringify(other)).toBe(false);
    }
    expect(posted({ ...g, pl: [g.pl[0]!, { ...g.pl[1]!, sh: readyHero(gameData, 'cleric', m1.level, 'Basher') }] }).ok).toBe(false);
    // One of each holds for her as well.
    const twice = posted(game([ready('Mark', 'wizard', ['basher']), seat(m1.level, ['justine'])]));
    expect(twice.ok).toBe(false);
    if (!twice.ok) expect(twice.error).toBe('Basher is in that game twice: once as a commander and once as a companion.');
  });

  it('as a companion she is the ready-made unit she always was', () => {
    const g = game([ready('Mark', 'wizard', ['basher']), castSeat('becks', starter('becks'), ['justine'])]);
    const battle = warbandBattle(deps, g)!;
    expect(battle.content.templates.basher!.abilities.map((a) => a.id)).toEqual(content.templates.basher!.abilities.map((a) => a.id));
  });
});
