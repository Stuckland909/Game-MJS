import { z } from 'zod';
import { levelOf, type GameData, type Reward, type Sheet } from './character';
import type { MissionData } from './schemas';

/**
 * The travel map. The party stands at one place and marches to the next mission. A march costs
 * days, a mount cuts them, and an Arcane wizard can open a portal back to a place already visited.
 * One unit on the campaign map is one league.
 */

/** Leagues a party covers in a day on foot. */
export const FOOT_PACE = 8;
/** Leagues a day added by each point of movement a mount gives. */
export const PACE_PER_MOVE = 4;
export const PORTAL_CLASS = 'wizard';
export const PORTAL_SPEC = 'arcane';
const MAX_DAYS = 99_999;

export const travelSchema = z.object({
  /** The mission whose place the party stands at. */
  at: z.string().max(40),
  /** Days spent on the road so far. */
  days: z.number().int().min(0).max(MAX_DAYS),
  /** Places the party has stood at, by mission id. */
  visited: z.array(z.string().max(40)).max(60),
});
export type Travel = z.infer<typeof travelSchema>;

export interface Place {
  id: string;
  name: string;
  at: [number, number];
}

export interface Route {
  from: Place;
  to: Place;
  leagues: number;
  /** Days for this party, with the mount it rides. */
  days: number;
  /** Days the same road takes on foot. */
  footDays: number;
  mount?: Reward;
  /** Saddlebag slots the mount carries into the battle. */
  carry: number;
  /** An Arcane wizard may step to a place the party has visited before. */
  portal: boolean;
}

/** Every mission is a place on the map. A mission without a position sits along a line, as the map draws it. */
export function placesOf(missions: readonly MissionData[]): Place[] {
  return missions.map((m) => ({ id: m.id, name: m.place ?? m.title, at: m.mapAt ?? [10 + m.order * 11, 50] }));
}

export function leaguesBetween(a: Place, b: Place): number {
  return Math.round(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]));
}

/** The mount in the kit, if the game knows it and the rider is of the level it asks. */
export function mountOf(data: GameData, sheet: Sheet): Reward | undefined {
  const worn = sheet.kit?.mount;
  const item = worn ? data.loot.items.find((r) => r.id === worn.id) : undefined;
  return item?.kind === 'mount' && levelOf(sheet) >= (item.minLevel ?? 1) ? item : undefined;
}

/** Leagues a day. A faster mount in battle is a faster mount on the road. */
export function paceOf(mount?: Reward): number {
  return FOOT_PACE + PACE_PER_MOVE * Math.max(0, mount?.mods?.move ?? 0);
}

export function daysFor(leagues: number, pace: number): number {
  return leagues <= 0 ? 0 : Math.max(1, Math.ceil(leagues / pace));
}

export function canPortal(sheet: Sheet): boolean {
  return sheet.classId === PORTAL_CLASS && sheet.specId === PORTAL_SPEC;
}

/** Where the party stands. Stored data is untrusted: unknown places are dropped and the party falls back to the first place. */
export function travelOf(places: readonly Place[], stored?: Travel): Travel {
  const first = places[0]?.id ?? '';
  const known = (id: string): boolean => places.some((p) => p.id === id);
  const at = stored && known(stored.at) ? stored.at : first;
  const visited = [...new Set([first, ...(stored?.visited ?? []).filter(known), at])];
  return { at, days: stored && known(stored.at) ? stored.days : 0, visited };
}

/** The road from where the party stands to another place. Undefined when the place is unknown or the party is already there. */
export function routeTo(data: GameData, places: readonly Place[], sheet: Sheet, stored: Travel | undefined, toId: string): Route | undefined {
  const t = travelOf(places, stored);
  const from = places.find((p) => p.id === t.at);
  const to = places.find((p) => p.id === toId);
  if (!from || !to || from.id === to.id) return undefined;
  const mount = mountOf(data, sheet);
  const leagues = leaguesBetween(from, to);
  const route: Route = {
    from,
    to,
    leagues,
    days: daysFor(leagues, paceOf(mount)),
    footDays: daysFor(leagues, paceOf()),
    carry: mount?.carry ?? 0,
    portal: canPortal(sheet) && t.visited.includes(to.id),
  };
  if (mount) route.mount = mount;
  return route;
}

/** Arrive. A march spends the route's days. A portal spends none, and is refused when the route does not allow one. */
export function arrive(places: readonly Place[], stored: Travel | undefined, route: Route, byPortal: boolean): Travel {
  const t = travelOf(places, stored);
  if (t.at !== route.from.id || (byPortal && !route.portal)) return t;
  return {
    at: route.to.id,
    days: Math.min(MAX_DAYS, t.days + (byPortal ? 0 : route.days)),
    visited: t.visited.includes(route.to.id) ? t.visited : [...t.visited, route.to.id],
  };
}
