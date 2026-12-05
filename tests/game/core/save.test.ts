import { describe, expect, it } from 'vitest';
import { gameData, missions } from '../../../src/game/config';
import { quickStartSheet } from '../../../src/game/core/character';
import { CODE_PREFIX, decodeProfile, emptySlots, encodeProfile, newProfile, parseSlots, recordResult } from '../../../src/game/core/save';
import LZString from 'lz-string';

const ids = missions.map((m) => m.id);
const profile = () => newProfile(quickStartSheet('Mark'), 1000);

describe('save codes', () => {
  it('round-trips a profile through a text code', () => {
    const p = { ...profile(), titles: ['the Prepared'] };
    const code = encodeProfile(p);
    expect(code.startsWith(CODE_PREFIX)).toBe(true);
    const back = decodeProfile(gameData, ids, `  ${code.slice(0, 20)}\n${code.slice(20)} `);
    expect(back).toEqual({ ok: true, profile: p });
  });

  it('rejects junk, damaged codes and payloads that break the schema', () => {
    expect(decodeProfile(gameData, ids, 'hello').ok).toBe(false);
    expect(decodeProfile(gameData, ids, `${CODE_PREFIX}!!!!`).ok).toBe(false);
    expect(decodeProfile(gameData, ids, CODE_PREFIX + 'x'.repeat(50_000)).ok).toBe(false);
    const forge = (o: unknown) => CODE_PREFIX + LZString.compressToEncodedURIComponent(JSON.stringify(o));
    expect(decodeProfile(gameData, ids, forge({ v: 1 })).ok).toBe(false);
    expect(decodeProfile(gameData, ids, forge({ ...profile(), sheet: { ...profile().sheet, name: '<img src=x onerror=alert(1)>'.repeat(3) } })).ok).toBe(false);
    expect(decodeProfile(gameData, ids, forge({ ...profile(), extra: '__proto__' })).ok).toBe(true);
  });

  it('rejects a code whose character breaks the game rules', () => {
    const cheat = { ...profile(), sheet: { ...profile().sheet, armour: 'plate' } };
    const res = decodeProfile(gameData, ids, encodeProfile(cheat));
    expect(res.ok).toBe(false);
    const maxed = { ...profile(), sheet: { ...profile().sheet, stats: { str: 8, agi: 8, vig: 8, int: 8, spi: 8, pre: 8 } } };
    expect(decodeProfile(gameData, ids, encodeProfile(maxed)).ok).toBe(false);
  });

  it('drops a battle for a mission this build does not have', () => {
    const p = { ...profile(), battle: { v: 1 as const, missionId: 'm99-nowhere', seed: 1, difficulty: 'easy' as const, rulesVersion: 3, log: [] } };
    const res = decodeProfile(gameData, ids, encodeProfile(p));
    expect(res.ok && res.profile.battle).toBeUndefined();
  });
});

describe('slots and progress', () => {
  it('keeps good slots and drops bad ones', () => {
    const raw = { v: 1, active: 2, slots: [profile(), { nonsense: true }, { ...profile(), sheet: { ...profile().sheet, weapon: 'greataxe' } }] };
    const slots = parseSlots(gameData, raw);
    expect(slots.active).toBe(2);
    expect(slots.slots[0]).not.toBeNull();
    expect(slots.slots[1]).toBeNull();
    expect(slots.slots[2]).toBeNull();
    expect(parseSlots(gameData, 'garbage')).toEqual(emptySlots());
    expect(parseSlots(gameData, null)).toEqual(emptySlots());
  });

  it('awards about three levels for a first win, less for a repeat, a little for a loss', () => {
    const win = { missionId: ids[0]!, honour: 'the Prepared', won: true, total: 700, difficulty: 'normal' as const, turns: 8 };
    const first = recordResult(profile(), win, 2000);
    expect(first.xp).toMatchObject({ gained: 300, before: 1, after: 4, firstWin: true });
    expect(first.profile.titles).toEqual(['the Prepared']);
    expect(first.profile.wins[ids[0]!]?.best).toBe(700);
    const again = recordResult(first.profile, { ...win, total: 650 }, 3000);
    expect(again.xp.gained).toBe(100);
    expect(again.profile.wins[ids[0]!]?.best).toBe(700);
    expect(again.profile.titles).toEqual(['the Prepared']);
    const loss = recordResult(profile(), { ...win, won: false, total: 0 }, 2000);
    expect(loss.xp.gained).toBe(40);
    expect(loss.profile.titles).toEqual([]);
    let p = profile();
    for (let i = 0; i < 30; i++) p = recordResult(p, { ...win, missionId: `m${i}` }, i).profile;
    expect(p.sheet.xp).toBe(1900);
  });
});
