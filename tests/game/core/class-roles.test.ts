import { describe, expect, it } from 'vitest';
import { gameData } from '../../../src/game/config';
import { classRoles } from '../../../src/game/core/character';

const roles = (id: string): string[] => classRoles(gameData.classes.find((c) => c.id === id)!);

describe('the roles a class offers', () => {
  it('lists the base role first, then each path in order', () => {
    expect(roles('priest')).toEqual(['healer', 'damage', 'tank']);
    expect(roles('warrior')).toEqual(['damage', 'tank']);
    expect(roles('warden')).toEqual(['tank', 'damage', 'healer']);
    expect(roles('wizard')).toEqual(['damage']);
    expect(roles('titan')).toEqual(['tank']);
  });

  it('starts with the base role and never repeats, for every class', () => {
    for (const c of gameData.classes) {
      const r = classRoles(c);
      expect(r[0], c.id).toBe(c.role ?? 'damage');
      expect(new Set(r).size, c.id).toBe(r.length);
    }
  });
});
