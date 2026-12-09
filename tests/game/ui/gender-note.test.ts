import { describe, expect, it } from 'vitest';
import { artManifest, gameData } from '../../../src/game/config';
import { gendersPainted } from '../../../src/game/core/portraits';
import { genderNote } from '../../../src/game/ui/creator-board';

describe('The note under the people when a painting is still to come', () => {
  const pairs = gameData.races.flatMap((r) => gameData.classes.map((c) => ({ raceId: r.id, classId: c.id, painted: gendersPainted(artManifest, r.id, c.id) })));

  it('shows for the gender a pairing lacks, and only for that one', () => {
    // The second paintings arrive in packs. This test follows the manifest, so it holds before and after the last pack.
    for (const p of pairs) {
      for (const g of ['m', 'f'] as const) {
        const note = genderNote(p.raceId, p.classId, g);
        if (!p.painted.includes(g)) expect(note, `${p.raceId} ${p.classId} ${g}`).toContain(`This painting as a ${g === 'f' ? 'woman' : 'man'} is still to come. The other one shows until then.`);
        else expect(note, `${p.raceId} ${p.classId} ${g}`).not.toContain('still to come');
      }
    }
  });

  it('says how the switch reads for the Forgeborn, who are built and not born', () => {
    const both = pairs.find((p) => p.raceId === 'forgeborn' && p.painted.length === 2);
    if (both) expect(genderNote('forgeborn', both.classId, 'f')).toContain('Woman shows the slim frame and Man the broad frame.');
  });

  it('counts the second paintings the game holds', () => {
    const twice = pairs.filter((p) => p.painted.length === 2).length;
    expect(pairs).toHaveLength(120);
    expect(pairs.every((p) => p.painted.length >= 1)).toBe(true);
    // 61 on 8 December. The last pack brings it to 120.
    expect(twice).toBeGreaterThanOrEqual(61);
  });
});
