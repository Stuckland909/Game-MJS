import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../../../src/game/core/types';
import { cueForAction, cuesFor, MAX_REPORT_CUES, play, playAll, setSound, soundOn } from '../../../src/game/ui/sound';

const damage = (amount: number): GameEvent => ({ t: 'damage', sourceId: 'p0', targetId: 'e0', amount, dtype: 'physical' }) as GameEvent;

describe('sound cues', () => {
  it('plays each kind of event once, in the order it first happened', () => {
    const events: GameEvent[] = [
      damage(4),
      { t: 'heal', sourceId: 'p1', targetId: 'p0', amount: 3 },
      damage(6),
      { t: 'fall', unitId: 'e0' } as GameEvent,
      { t: 'heal', sourceId: 'p1', targetId: 'p0', amount: 2 },
    ];
    expect(cuesFor(events)).toEqual(['hit', 'heal', 'fall']);
  });

  it('is silent for a quiet turn and for a blow that did no damage', () => {
    expect(cuesFor([])).toEqual([]);
    expect(cuesFor([damage(0)])).toEqual([]);
  });

  it('ends on the outcome, and never plays more than the cap', () => {
    const events: GameEvent[] = [
      damage(5),
      { t: 'heal', sourceId: 'p1', targetId: 'p0', amount: 3 },
      { t: 'fall', unitId: 'e0' } as GameEvent,
      { t: 'surrender', unitId: 'e1' },
      { t: 'capture', supplyId: 'camp', side: 'player' },
      { t: 'twist', kind: 'storm', phase: 'arrives' },
      { t: 'outcome', outcome: 'victory', reason: 'rout' },
    ];
    const cues = cuesFor(events);
    expect(cues).toHaveLength(MAX_REPORT_CUES);
    expect(cues[cues.length - 1]).toBe('victory');
    expect(cuesFor([{ t: 'outcome', outcome: 'defeat', reason: 'hero' }])).toEqual(['defeat']);
  });

  it('gives fire and taming their own sounds', () => {
    expect(cuesFor([{ t: 'twist', kind: 'fire', phase: 'arrives' }])).toEqual(['fire']);
    expect(cuesFor([{ t: 'twist', kind: 'fire', phase: 'warning' }])).toEqual(['twist']);
    expect(cuesFor([{ t: 'twist', kind: 'storm', phase: 'ends' }])).toEqual([]);
    expect(cuesFor([{ t: 'fx', fx: 'tame', unitId: 'p0' }])).toEqual(['tame']);
  });

  it('is the same for the same turn every time', () => {
    const events: GameEvent[] = [damage(3), { t: 'capture', supplyId: 'camp', side: 'enemy' }];
    expect(cuesFor(events)).toEqual(cuesFor(events));
  });

  it('maps buttons to cues', () => {
    expect(cueForAction('seal')).toBeUndefined();
    expect(cueForAction('toggle-setting')).toBeUndefined();
    expect(cueForAction('begin')).toBe('march');
    expect(cueForAction('spoils-take')).toBe('reward');
    expect(cueForAction('anything-else')).toBe('tap');
  });

  it('starts off, and playing without a browser does nothing', () => {
    expect(soundOn()).toBe(false);
    expect(() => play('tap')).not.toThrow();
    setSound(true);
    expect(soundOn()).toBe(true);
    expect(() => playAll(['hit', 'victory'])).not.toThrow();
    setSound(false);
  });
});
