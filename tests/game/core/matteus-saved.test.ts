import { describe, expect, it } from 'vitest';
import { artManifest, chronicler, content, gameData, missions } from '../../../src/game/config';
import { callingSheet, seatAlias, seatOfCommander, starterCommander, starterOf } from '../../../src/game/core/calling';
import { levelOf, validateSheet, XP_PER_LEVEL } from '../../../src/game/core/character';
import { heroPortrait } from '../../../src/game/core/portraits';
import type { PostDeps } from '../../../src/game/core/post';
import { newProfile, parseSlots } from '../../../src/game/core/save';
import { claimWarband, readWarband, startWarband, type WarbandGame, type WarbandSeat } from '../../../src/game/core/warband';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const m1 = missions[0]!;
const saved = starterCommander(gameData, 'ally')!;
const subjectOf = (who: Parameters<typeof heroPortrait>[2], tier: 't1' | 't2' | 't3' = 't2'): string => {
  const p = heroPortrait(artManifest, gameData.classes, who, tier);
  return p.kind === 'art' ? (p.subject ?? '') : '';
};
const asHero = (over: Record<string, string | undefined> = {}): Parameters<typeof heroPortrait>[2] =>
  ({ name: saved.name, raceId: saved.raceId, classId: saved.classId, specId: 'desolation', look: saved.look, gender: saved.gender, ...over }) as Parameters<typeof heroPortrait>[2];

describe('Matteus as a saved commander', () => {
  it('is made from the seat he starts in: a Dark Elf Warlock of the Desolation path, a man, at level 1', () => {
    expect(saved).toMatchObject({ name: 'Matteus', raceId: 'dark-elf', classId: 'warlock', look: 'matteus', gender: 'm', path: 'desolation', xp: 0 });
    expect(levelOf(saved)).toBe(1);
    expect(validateSheet(gameData, saved)).toEqual([]);
    // No other seat's starter carries a name, so no other seat makes a commander to keep.
    for (const f of gameData.family ?? []) if (f.id !== 'ally') expect(starterCommander(gameData, f.id)).toBeUndefined();
  });

  it('survives a save and a reload as he was made', () => {
    const back = parseSlots(gameData, JSON.parse(JSON.stringify({ active: 1, slots: [null, newProfile(saved, 5), null] })));
    expect(back.active).toBe(1);
    expect(back.slots[1]?.sheet).toMatchObject({ name: 'Matteus', raceId: 'dark-elf', classId: 'warlock', look: 'matteus', gender: 'm', path: 'desolation' });
  });

  it('wears the Matteus painting at every tier, in full colour', () => {
    for (const tier of ['t1', 't2', 't3'] as const) {
      const p = heroPortrait(artManifest, gameData.classes, asHero(tier === 't1' ? { specId: undefined } : {}), tier);
      expect(p.kind).toBe('art');
      if (p.kind !== 'art') continue;
      expect(p.subject).toBe('matteus');
      expect(p.sketch).toBe(false);
      expect(p.alt.startsWith('Matteus as ')).toBe(true);
    }
    // The name is his whatever the capitals, and without the look the creator would have stored.
    expect(subjectOf(asHero({ name: ' matteus ' }))).toBe('matteus');
    expect(subjectOf(asHero({ look: 'dark-elf-warlock-m' }))).toBe('matteus');
  });

  it('keeps the painting to him: another name, people, class or gender never wears it', () => {
    expect(subjectOf(asHero({ name: 'Mark' }))).not.toBe('matteus');
    expect(subjectOf(asHero({ name: 'Matt' }))).not.toBe('matteus');
    expect(subjectOf(asHero({ gender: 'f' }))).not.toBe('matteus');
    expect(subjectOf(asHero({ raceId: 'human', look: undefined }))).not.toBe('matteus');
    expect(subjectOf(asHero({ classId: 'wizard', specId: undefined, look: undefined }))).not.toBe('matteus');
  });

  it("is the Ally's seat, and no other commander is", () => {
    expect(seatOfCommander(gameData, saved)).toBe('ally');
    expect(seatOfCommander(gameData, { ...saved, name: 'matteus' })).toBe('ally');
    expect(seatOfCommander(gameData, { ...saved, name: 'Mark' })).toBeUndefined();
    expect(seatOfCommander(gameData, { ...saved, raceId: 'human' })).toBeUndefined();
    expect(seatOfCommander(gameData, { ...saved, classId: 'wizard' })).toBeUndefined();
  });

  it('knows when the seat is seen as him: under his name, or in his painting', () => {
    const start = starterOf(gameData, 'ally')!;
    const { name: _name, ...plain } = start;
    expect(seatAlias(gameData, 'ally', start)).toBe('Matteus');
    expect(seatAlias(gameData, 'ally', plain)).toBe('Matteus');
    expect(seatAlias(gameData, 'ally', { raceId: 'starborn', classId: 'warden', look: 'ally' })).toBeUndefined();
    expect(seatAlias(gameData, 'ally', undefined)).toBeUndefined();
    expect(seatAlias(gameData, 'kenny', plain)).toBeUndefined();
  });
});

describe('Matteus in a warband', () => {
  const grown = { ...saved, xp: 4 * XP_PER_LEVEL };
  const mark: WarbandSeat = { n: 'Mark', sh: callingSheet(gameData, 'Mark', { raceId: 'human', classId: 'wizard' }, m1.level)!, p: [] };
  const matteus: WarbandSeat = { n: 'Matteus', sh: grown, p: [] };
  const open = (host: WarbandSeat, n = 4): WarbandGame => startWarband({ id: 'matt2345', seed: 9, mission: m1.id, difficulty: 'easy', names: [host.n, ...Array.from({ length: n - 1 }, (_, i) => `Seat ${i + 2}`)], host });
  const start = starterOf(gameData, 'ally')!;
  const { name: _name, ...plain } = start;
  const allyName = content.templates['ally']!.name;
  const castAlly = (k: typeof plain): WarbandSeat => ({ n: allyName, sh: callingSheet(gameData, allyName, k, m1.level)!, p: [], c: { id: 'ally', k } });

  it('sits as a plain commander with the level and gear he has earned', () => {
    const g = claimWarband(open(mark), 1, matteus);
    const r = readWarband(deps, g);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.game.pl[1]?.sh.xp).toBe(4 * XP_PER_LEVEL);
    expect(r.game.pl[1]?.c).toBeUndefined();
  });

  it("refuses a second Matteus: the Ally's seat as it starts cannot sit beside him", () => {
    const g = claimWarband(claimWarband(open(mark), 1, matteus), 2, castAlly(plain));
    const r = readWarband(deps, g);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('Matteus is in that game twice');
    // The Ally's seat under another calling is no longer seen as him.
    const other = { raceId: 'starborn', classId: 'warden', look: 'ally', specId: 'aegis' };
    expect(readWarband(deps, claimWarband(claimWarband(open(mark), 1, matteus), 2, castAlly(other))).ok).toBe(true);
    // Without him at the table the seat is free as before.
    expect(readWarband(deps, claimWarband(open(mark), 2, castAlly(plain))).ok).toBe(true);
  });

  it('refuses the Ally as a companion beside him while the Ally fights as Matteus', () => {
    const two = (y: WarbandSeat['y']): WarbandGame => claimWarband(open({ ...mark, p: ['ally'], ...(y ? { y } : {}) }, 2), 1, { ...matteus, p: ['ethan'] });
    const r = readWarband(deps, two({ ally: start }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('Matteus is in that game twice');
  });
});
