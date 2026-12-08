import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions } from '../../../src/game/config';
import { callingSheet, castCommander, starterOf, specsOf, type SeatCalling } from '../../../src/game/core/calling';
import { heroTemplate } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { type PostDeps, unpack } from '../../../src/game/core/post';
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
