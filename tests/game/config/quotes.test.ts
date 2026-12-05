import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import quotes from '../../../src/game/config/quotes.json';
import { missions } from '../../../src/game/config';

const source = readFileSync('docs/sources/art-of-war-giles-1910-pg17405.txt', 'utf8').replace(/\s+/g, ' ');

describe('Sun Tzu quotes', () => {
  it('match the Giles source file word for word', () => {
    for (const [id, q] of Object.entries(quotes.quotes)) {
      expect(source.includes(q.text), `quote ${id} is not in the source text`).toBe(true);
    }
  });
  it('every mission quote id, if set, points at a quote or is absent', () => {
    for (const m of missions) {
      if (m.quoteId) expect(Object.keys(quotes.quotes)).toContain(m.quoteId);
    }
  });
});
