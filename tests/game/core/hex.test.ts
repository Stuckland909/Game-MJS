import { describe, expect, it } from 'vitest';
import { axialToOffset, distance, neighbours, offsetToAxial } from '../../../src/game/core/hex';

describe('hex maths', () => {
  it('round-trips offset and axial coordinates', () => {
    for (let r = 0; r < 10; r++) for (let c = 0; c < 8; c++) expect(axialToOffset(offsetToAxial(c, r))).toEqual([c, r]);
  });
  it('gives six neighbours at distance one', () => {
    const h = { q: 2, r: 3 };
    expect(neighbours(h).every((n) => distance(h, n) === 1)).toBe(true);
  });
});
