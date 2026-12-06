import { describe, expect, it } from 'vitest';
import { content, missions } from '../../../src/game/config';
import { createGame } from '../../../src/game/core/game';
import type { GameEvent } from '../../../src/game/core/types';
import { reportLines, statusTag, STATUS_LABEL } from '../../../src/game/ui/text';

const state = createGame(missions[0]!, content, 'normal', 1);
const me = state.units.find((x) => x.side === 'player')!;
const ally = state.units.filter((x) => x.side === 'player')[1]!;
const lines = (events: GameEvent[]): string[] => reportLines(content, state, state, events, () => true);

describe('the turn report', () => {
  it('never prints an ability id', () => {
    const out = lines([{ t: 'ability', unitId: me.id, abilityId: 'shift-0', targetId: me.id }]);
    expect(out.join(' ')).not.toContain('shift-0');
  });

  it('prints nothing for a cleanse that removed nothing or a heal that restored nothing', () => {
    expect(lines([{ t: 'cleanse', targetId: me.id, removed: 0 }, { t: 'heal', sourceId: me.id, targetId: me.id, amount: 0 }])).toEqual([]);
  });

  it('prints one plain line when an ability had no other result', () => {
    const area = lines([
      { t: 'ability', unitId: me.id, abilityId: 'x', targetId: me.id },
      { t: 'cleanse', targetId: me.id, removed: 0 },
      { t: 'cleanse', targetId: ally.id, removed: 0 },
    ]);
    expect(area.filter((l) => l.includes('nothing to cleanse'))).toHaveLength(1);
    const heal = lines([{ t: 'ability', unitId: me.id, abilityId: 'x', targetId: me.id }, { t: 'heal', sourceId: me.id, targetId: me.id, amount: 0 }]);
    expect(heal.join(' ')).toContain('already at full health');
    const real = lines([{ t: 'ability', unitId: me.id, abilityId: 'x', targetId: me.id }, { t: 'cleanse', targetId: me.id, removed: 0 }, { t: 'cleanse', targetId: ally.id, removed: 1 }]);
    expect(real.join(' ')).not.toContain('nothing to cleanse');
  });

  it('names shields and wards by the word they were given under', () => {
    expect(lines([{ t: 'fx', fx: 'shield', unitId: me.id, n: 11 }])[0]).toContain('shielded against the next 11 damage');
    const hit = (absorbedBy: 'ward' | 'shield'): string =>
      lines([{ t: 'damage', sourceId: ally.id, targetId: me.id, amount: 1, absorbed: 4, absorbedBy, dtype: 'physical', flanked: false }])[0]!;
    expect(hit('shield')).toContain('4 absorbed by a shield');
    expect(hit('ward')).toContain('4 absorbed by a ward');
  });

  it('labels every status kind for the player', () => {
    for (const label of Object.values(STATUS_LABEL)) expect(label).toMatch(/^[A-Z][a-z ]+$/);
    expect(Object.keys(STATUS_LABEL)).toHaveLength(15);
    expect(statusTag(content, me, { kind: 'taunt', turns: 1 })).toBe('Taunted, 1 turn left');
    expect(statusTag(content, me, { kind: 'transform', turns: 3, note: me.templateId })).toMatch(/ form, 3 turns left$/);
  });
});
