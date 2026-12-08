import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { artManifest, gameData } from '../../../src/game/config';
import { callingTitle } from '../../../src/game/core/calling';

const src = fileURLToPath(new URL('../../../src', import.meta.url));
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(json|ts|css|html)$/.test(e.name) ? [join(dir, e.name)] : []));

/** An id, a file name or a path: lower case, with no spaces. These keep the old word so saves, codes and art still load. */
const isId = (s: string): boolean => /^[a-z0-9./_-]+$/.test(s);

const strings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
};

describe('The people called Dragonblood', () => {
  it('is named Dragonblood, under the id the saves already hold', () => {
    const race = gameData.races.find((r) => r.id === 'dragonborn')!;
    expect(race.name).toBe('Dragonblood');
    expect(callingTitle(gameData, { raceId: 'dragonborn', classId: 'paladin' })).toBe('Dragonblood Paladin');
    expect(artManifest.races.dragonborn?.file).toBe('races/dragonborn.webp');
  });

  it('shows the old name in no display string of the content files. Ids are exempt', () => {
    const config = join(src, 'game', 'config');
    for (const f of readdirSync(config).filter((n) => n.endsWith('.json'))) {
      const bad = strings(JSON.parse(readFileSync(join(config, f), 'utf8'))).filter((s) => /dragonborn/i.test(s) && !isId(s));
      expect(bad, f).toEqual([]);
    }
  });

  it('spells the old name with a capital nowhere in the game\'s source', () => {
    // An id is lower case. A capital means the word is on show to a player or a reader.
    for (const f of files(src)) expect(/Dragonborn/.test(readFileSync(f, 'utf8')), f).toBe(false);
  });

  it('says Dragonblood in every alt text of a Dragonblood painting', () => {
    const mine = Object.values(artManifest.subjects).filter((s) => s.race === 'dragonborn' && !s.character);
    expect(mine.length).toBeGreaterThan(15);
    for (const s of mine) for (const t of s.tiers) expect(t.alt, t.file).toMatch(/Dragonblood/);
    expect(artManifest.races.dragonborn?.alt).toMatch(/Dragonblood/);
  });
});
