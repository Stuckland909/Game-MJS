import { describe, expect, it } from 'vitest';
import { artManifest, content, gameData, roster } from '../../../src/game/config';
import { applyCallings, readyCalling, starterOf, validCalling, withStarters } from '../../../src/game/core/calling';
import { quickStartSheet } from '../../../src/game/core/character';
import { companionPortrait, heroPortrait, paintedChoices } from '../../../src/game/core/portraits';
import { markNewStart, newProfile, takeNewStart, tidyCallings } from '../../../src/game/core/save';

const OLD = { raceId: 'starborn', classId: 'warden', look: 'ally', specId: 'aegis' };
const seat = { name: 'The Ally', raceId: 'dark-elf', classId: 'warlock', specId: 'desolation', look: 'matteus', gender: 'm' as const, fights: 'Matteus' };

describe("Matteus, the Ally's seat", () => {
  it('begins as a Dark Elf Warlock of the Desolation path, a man, who fights as Matteus', () => {
    const start = starterOf(gameData, 'ally')!;
    expect(start).toEqual({ raceId: 'dark-elf', classId: 'warlock', look: 'matteus', gender: 'm', specId: 'desolation', name: 'Matteus' });
    expect(validCalling(gameData, start)).toBe(true);
    expect(readyCalling(gameData, start)).toBe(true);
    expect(withStarters(gameData, undefined)!['ally']).toEqual(start);
  });

  it('takes the field under his name, and keeps the gift of the seat', () => {
    const t = applyCallings(content, gameData, withStarters(gameData, undefined)).templates['ally']!;
    expect(t.name).toBe('Matteus');
    expect(t.role).toBe('damage');
    expect(t.abilities.map((a) => a.id)).toContain('ally-raise-the-ward');
    // The seat keeps its place and its words in the roster.
    expect(roster.find((c) => c.id === 'ally')).toMatchObject({ templateId: 'ally', personal: true, chooses: true });
  });

  it('wears a painting of his own at every tier, in full colour', () => {
    for (const tier of ['t1', 't2', 't3'] as const) {
      const p = companionPortrait(artManifest, gameData.classes, seat, tier);
      expect(p.kind).toBe('art');
      if (p.kind !== 'art') continue;
      expect(p.subject).toBe('matteus');
      expect(p.sketch).toBe(false);
      expect(p.alt.startsWith('Matteus as ')).toBe(true);
    }
  });

  it('keeps the painting to him: no picker offers it and no one else wears it', () => {
    expect(artManifest.subjects['matteus']).toMatchObject({ character: 'Matteus', reserved: true, race: 'dark-elf', class: 'warlock', gender: 'm' });
    expect(paintedChoices(artManifest).map((c) => c.look)).not.toContain('matteus');
    const hero = heroPortrait(artManifest, gameData.classes, { name: 'Mark', raceId: 'dark-elf', classId: 'warlock', specId: 'desolation', look: 'matteus', gender: 'm' }, 't2');
    expect(hero.kind === 'art' ? (hero.subject ?? '') : '').not.toBe('matteus');
    // The same seat under another name, or as another people or class, wears the painting of what it is.
    const other = (over: Record<string, string | undefined>): string => {
      const p = companionPortrait(artManifest, gameData.classes, { ...seat, ...over } as Parameters<typeof companionPortrait>[2], 't2');
      return p.kind === 'art' ? (p.subject ?? '') : '';
    };
    expect(other({ fights: undefined })).not.toBe('matteus');
    expect(other({ fights: 'Someone' })).not.toBe('matteus');
    expect(other({ raceId: 'starborn', classId: 'warden', specId: 'aegis', look: 'ally' })).toBe('ally');
    // The look of the Starborn Warden is still there to pick.
    expect(paintedChoices(artManifest).map((c) => c.look)).toContain('ally');
  });

  it('shows in a save where the seat was never changed, and leaves a changed seat alone', () => {
    const base = newProfile(quickStartSheet('Mark'), 1);
    const justine = { raceId: 'elf', classId: 'ranger', look: 'jus', specId: 'scout' };
    // A save written before: the old start stored as it stood.
    const before = tidyCallings(gameData, { ...base, callings: { ally: OLD, justine } });
    expect(before.callings).toEqual({ justine });
    expect(withStarters(gameData, before.callings)!['ally']).toEqual(starterOf(gameData, 'ally'));
    // A seat the player set keeps what was set.
    const traits = { ...OLD, name: 'Shield' };
    expect(takeNewStart({ ...base, callings: { ally: traits } }).callings).toEqual({ ally: traits });
    const paladin = { raceId: 'human', classId: 'paladin', specId: 'protector' };
    expect(takeNewStart({ ...base, callings: { ally: paladin } }).callings).toEqual({ ally: paladin });
    // A save written since carries the mark, so a Starborn Warden chosen now stays.
    const since = markNewStart({ ...base, callings: { ally: OLD } });
    expect(since.seen).toContain('starter-matteus');
    expect(tidyCallings(gameData, since).callings).toEqual({ ally: OLD });
    expect(markNewStart(since)).toBe(since);
  });
});
