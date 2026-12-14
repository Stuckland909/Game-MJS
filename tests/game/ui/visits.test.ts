import { describe, expect, it } from 'vitest';
import { visitBody, visitWords, viewVisits, type VisitLine } from '../../../src/game/ui/visits';

const title = (id: string): string | undefined => (id === 'm1-laying-plans' ? 'The Ford at Greywater' : undefined);
const at = Date.UTC(2026, 11, 14, 18, 5);
const row = (over: Partial<VisitLine> = {}): VisitLine => ({ at, device: 'abc123def456', kind: 'battle', name: 'Mark', mission: 'm1-laying-plans', mode: 'campaign', level: 3, ...over });

describe('a visit line', () => {
  it('carries the device number, the name, the battle and the level, and leaves out anything that does not fit', () => {
    expect(visitBody('battle', { name: ' Mark ', mission: 'm1-laying-plans', mode: 'campaign', level: 3 }, 'abc123def456')).toEqual({ d: 'abc123def456', k: 'battle', n: 'Mark', m: 'm1-laying-plans', o: 'campaign', l: 3 });
    expect(visitBody('open', { name: '<b>x</b>', mission: '../x', level: 40 }, 'abc123def456')).toEqual({ d: 'abc123def456', k: 'open' });
  });

  it('reads as plain words', () => {
    expect(visitWords(row(), title)).toBe('Mark, level 3. Began The Ford at Greywater.');
    expect(visitWords(row({ kind: 'won' }), title)).toBe('Mark, level 3. Won The Ford at Greywater.');
    expect(visitWords(row({ kind: 'open', name: '', level: 0 }), title)).toBe('No commander yet. Opened the game.');
    expect(visitWords(row({ mode: 'drill', mission: '' }), title)).toBe('Mark, level 3. Began the drill yard.');
    expect(visitWords(row({ mode: 'together', kind: 'lost' }), title)).toBe('Mark, level 3. Lost a battle together, The Ford at Greywater.');
  });

  it('shows the log by day, numbers the devices, and escapes every name', () => {
    const html = viewVisits(
      { key: 'k', me: 'zzzzzzzzzzzz', rows: [row({ kind: 'won', at: at + 60_000 }), row({ device: 'zzzzzzzzzzzz', name: 'Matt', kind: 'open' }), row({ name: '<img src=x>' })] },
      title,
    );
    expect(html).toContain('Who played');
    expect(html).toContain('2 devices, 1 battle begun');
    expect(html).toContain('This device');
    expect(html).toContain('Device 1');
    expect(html).not.toContain('<img src=x>');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(viewVisits({ key: '', me: 'x', rows: [] }, title)).toContain('No one has opened the game since the log began.');
  });
});
