import { describe, expect, it } from 'vitest';
import { chronicler, gameData, missions } from '../../../src/game/config';
import { sentenceCount } from '../../../src/game/core/chronicler';
import { readyHero } from '../../../src/game/core/duel';
import { arrive, canPortal, daysFor, FOOT_PACE, leaguesBetween, mountOf, paceOf, placesOf, routeTo, travelOf, travelSchema } from '../../../src/game/core/travel';

const places = placesOf(missions);
const first = places[0]!;
const second = places[1]!;
const third = places[2]!;
const warrior = readyHero(gameData, 'warrior', 5, 'Mark');
const withMount = (id: string) => ({ ...warrior, kit: { mount: { id, tier: 0 } } });

describe('the travel map', () => {
  it('every mission is a place, and the party starts at the first', () => {
    expect(places).toHaveLength(missions.length);
    expect(new Set(places.map((p) => p.name)).size).toBe(places.length);
    expect(travelOf(places)).toEqual({ at: first.id, days: 0, visited: [first.id] });
  });

  it('a march takes at least a day and no route leads to where the party stands', () => {
    expect(routeTo(gameData, places, warrior, undefined, first.id)).toBeUndefined();
    expect(routeTo(gameData, places, warrior, undefined, 'nowhere')).toBeUndefined();
    const r = routeTo(gameData, places, warrior, undefined, second.id)!;
    expect(r.leagues).toBe(leaguesBetween(first, second));
    expect(r.days).toBe(Math.ceil(r.leagues / FOOT_PACE));
    expect(r.footDays).toBe(r.days);
    expect(r.carry).toBe(0);
    expect(daysFor(1, 100)).toBe(1);
    expect(daysFor(0, 8)).toBe(0);
  });

  it('a mount cuts the days and brings its saddlebags, and a faster mount cuts more', () => {
    const foot = routeTo(gameData, places, warrior, undefined, second.id)!;
    const mule = routeTo(gameData, places, withMount('hill-mule'), undefined, second.id)!;
    const strider = routeTo(gameData, places, withMount('courier-strider'), undefined, second.id)!;
    expect(mule.days).toBeLessThan(foot.days);
    expect(strider.days).toBeLessThan(mule.days);
    expect(mule.footDays).toBe(foot.days);
    expect(mule.carry).toBe(2);
    expect(mule.mount?.name).toBe('Hill Mule');
    expect(paceOf(mountOf(gameData, withMount('hill-mule')))).toBeGreaterThan(paceOf());
    // A mount the game does not know is no mount.
    expect(mountOf(gameData, withMount('war-dragon'))).toBeUndefined();
    for (const m of gameData.loot.items.filter((i) => i.kind === 'mount')) expect(paceOf(m), m.id).toBeGreaterThan(FOOT_PACE);
  });

  it('arriving spends the days and remembers the place', () => {
    const r = routeTo(gameData, places, warrior, undefined, second.id)!;
    const t = arrive(places, undefined, r, false);
    expect(t).toEqual({ at: second.id, days: r.days, visited: [first.id, second.id] });
    // The same route cannot be marched twice from the new camp.
    expect(arrive(places, t, r, false)).toEqual(t);
    const on = routeTo(gameData, places, warrior, t, third.id)!;
    expect(arrive(places, t, on, false).days).toBe(r.days + on.days);
  });

  it('only an Arcane wizard opens a portal, and only to a place already visited', () => {
    const arcane = readyHero(gameData, 'wizard', 12, 'Mark', 'arcane');
    const elemental = readyHero(gameData, 'wizard', 12, 'Mark', 'elemental');
    expect(canPortal(arcane)).toBe(true);
    expect(canPortal(elemental)).toBe(false);
    expect(canPortal(warrior)).toBe(false);
    const camp = { at: third.id, days: 9, visited: [first.id, second.id, third.id] };
    const back = routeTo(gameData, places, arcane, camp, first.id)!;
    expect(back.portal).toBe(true);
    expect(arrive(places, camp, back, true)).toEqual({ at: first.id, days: 9, visited: camp.visited });
    // A place never seen is closed, and so is every place for another wizard.
    expect(routeTo(gameData, places, arcane, camp, places[3]!.id)!.portal).toBe(false);
    const other = routeTo(gameData, places, elemental, camp, first.id)!;
    expect(other.portal).toBe(false);
    expect(arrive(places, camp, other, true)).toEqual(travelOf(places, camp));
  });

  it('stored travel is untrusted', () => {
    expect(travelOf(places, { at: 'nowhere', days: 40, visited: ['nowhere', second.id] })).toEqual({ at: first.id, days: 0, visited: [first.id, second.id] });
    expect(travelSchema.safeParse({ at: first.id, days: -1, visited: [] }).success).toBe(false);
    expect(travelSchema.safeParse({ at: first.id, days: 1.5, visited: [] }).success).toBe(false);
    expect(travelSchema.safeParse({ at: 'x'.repeat(41), days: 1, visited: [] }).success).toBe(false);
  });

  it('the Chronicler keeps to three sentences on the road', () => {
    for (const l of [...chronicler.travel.foot, ...chronicler.travel.mounted, ...chronicler.travel.portal]) expect(sentenceCount(l), l).toBeLessThanOrEqual(3);
  });
});
