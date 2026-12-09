import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { artManifest, gameData, missions } from '../../../src/game/config';
import { callingTitle } from '../../../src/game/core/calling';
import { quickStartSheet, validateSheet } from '../../../src/game/core/character';
import { decodeProfile, emptySlots, encodeProfile, migrateStored, newProfile, parseSlots, CODE_PREFIX } from '../../../src/game/core/save';
import LZString from 'lz-string';

const root = fileURLToPath(new URL('../../..', import.meta.url));

/** The people's first name, in two pieces, so that this file does not hold the word it forbids. */
const FIRST = 'dragon' + 'born';
const OLD = new RegExp(FIRST, 'i');

const BINARY = /\.(webp|jpe?g|png|gif|ico|woff2?|ttf|sqlite(-wal|-shm)?|pdf|zip)$/i;
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

describe('The people called Dragonblood', () => {
  it('is named Dragonblood, under the id dragonblood', () => {
    const race = gameData.races.find((r) => r.id === 'dragonblood')!;
    expect(race.name).toBe('Dragonblood');
    expect(callingTitle(gameData, { raceId: 'dragonblood', classId: 'paladin' })).toBe('Dragonblood Paladin');
    expect(artManifest.races.dragonblood?.file).toBe('races/dragonblood.webp');
  });

  it('holds the first name in no text file of the game, its tests, its scripts or its docs, in any case', () => {
    const bad: string[] = [];
    for (const dir of ['src', 'tests', 'e2e', 'scripts', join('server', 'src'), 'docs']) {
      for (const f of walk(join(root, dir))) if (!BINARY.test(f) && OLD.test(readFileSync(f, 'utf8'))) bad.push(f.slice(root.length));
    }
    expect(bad).toEqual([]);
  });

  it('holds the first name in no file name of the art', () => {
    const bad = [join('src', 'game', 'art'), join('docs', 'art')].flatMap((dir) => walk(join(root, dir))).filter((f) => OLD.test(f.slice(root.length)));
    expect(bad).toEqual([]);
  });

  it('says Dragonblood in every alt text of a Dragonblood painting', () => {
    const mine = Object.values(artManifest.subjects).filter((s) => s.race === 'dragonblood' && !s.character);
    expect(mine.length).toBeGreaterThan(15);
    for (const s of mine) for (const t of s.tiers) expect(t.alt, t.file).toMatch(/Dragonblood/);
    expect(artManifest.races.dragonblood?.alt).toMatch(/Dragonblood/);
  });
});

describe('A save made before 9 December 2026', () => {
  // A human names two free stats. A Dragonblood has none to name.
  const sheet = { ...quickStartSheet('Mark'), raceId: 'dragonblood', freeLean: [] };
  const today = newProfile(sheet, 1000);
  /** The same text as the game wrote it before the rename. */
  const asStoredThen = (v: unknown): string => JSON.stringify(v).split('dragonblood').join(FIRST);

  it('starts from a sheet the rules accept', () => {
    expect(validateSheet(gameData, sheet)).toEqual([]);
  });

  it('is rewritten to the new id before it is parsed', () => {
    expect(migrateStored(`{"raceId":"${FIRST}","also":["${FIRST}-paladin"]}`)).toBe('{"raceId":"dragonblood","also":["dragonblood-paladin"]}');
    expect(migrateStored('{"raceId":"elf"}')).toBe('{"raceId":"elf"}');
  });

  it('moves the Ally\'s first id to the new one as a key and in a list, and leaves a typed name alone', () => {
    expect(migrateStored('{"party":["becks","matt"],"callings":{"matt":{"raceId":"elf"}},"name":"matt"}')).toBe('{"party":["becks","ally"],"callings":{"ally":{"raceId":"elf"}},"name":"matt"}');
    expect(migrateStored('{"party":["matt"],"name":"Matt"}')).toBe('{"party":["ally"],"name":"Matt"}');
  });

  it('loads into its slot with the new id, where the raw text would be dropped', () => {
    const raw = asStoredThen({ ...emptySlots(), slots: [today, null, null] });
    expect(OLD.test(raw)).toBe(true);
    expect(parseSlots(gameData, JSON.parse(raw)).slots[0]).toBeNull();
    const slots = parseSlots(gameData, JSON.parse(migrateStored(raw)));
    expect(slots.slots[0]?.sheet.raceId).toBe('dragonblood');
    expect(slots.slots[0]).toEqual(today);
  });

  it('loads from a save code written before the rename', () => {
    const code = CODE_PREFIX + LZString.compressToEncodedURIComponent(asStoredThen(today));
    expect(code).not.toBe(encodeProfile(today));
    expect(decodeProfile(gameData, missions.map((m) => m.id), code)).toEqual({ ok: true, profile: today });
  });
});
