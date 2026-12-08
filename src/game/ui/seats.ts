import { z } from 'zod';
import { callingsSchema, readyCalling, type Calling, type Callings, type SeatCalling } from '../core/calling';
import type { GameData } from '../core/character';
import { load, store, STORE } from './store';

/**
 * What this device last played each of the family as in shared play, and who it last sat as.
 * It needs no save: a phone that has never run the campaign still remembers that its owner plays Becks as a Dwarf Paladin.
 * Nothing here is trusted. Each calling is checked against the rules again when it is read.
 */

const fileSchema = z.object({ v: z.literal(1), last: z.string().max(40).optional(), k: callingsSchema });

function read(data: GameData): { last?: string; k: Callings } {
  const parsed = fileSchema.safeParse(load<unknown>(STORE.cast, null));
  if (!parsed.success) return { k: {} };
  const family = new Set((data.family ?? []).map((f) => f.id));
  const k: Callings = {};
  for (const [id, c] of Object.entries(parsed.data.k)) if (family.has(id) && readyCalling(data, c)) k[id] = c;
  const sat = parsed.data.last && (family.has(parsed.data.last) || (data.readyCast ?? []).some((f) => f.id === parsed.data.last));
  return { ...(sat ? { last: parsed.data.last } : {}), k };
}

/** The callings this device remembers for the family in shared play. */
export const seatCallings = (data: GameData): Callings => read(data).k;

/** The one of the family this device last sat as. */
export const lastSeat = (data: GameData): string | undefined => read(data).last;

/** A seat calling carries no fighting name: the seat sits under the character's own. */
export function plainCalling(c: Calling): SeatCalling {
  return {
    raceId: c.raceId,
    classId: c.classId,
    ...(c.look ? { look: c.look } : {}),
    ...(c.gender ? { gender: c.gender } : {}),
    ...(c.specId ? { specId: c.specId } : {}),
    ...(c.traits ? { traits: [...c.traits] } : {}),
  };
}

/** Remember a calling for one of the family. One that does not stand under the rules is not kept. */
export function rememberSeatCalling(data: GameData, id: string, c: Calling): void {
  const now = read(data);
  const plain = plainCalling(c);
  if (!(data.family ?? []).some((f) => f.id === id) || !readyCalling(data, plain)) return;
  store(STORE.cast, { v: 1, ...(now.last ? { last: now.last } : {}), k: { ...now.k, [id]: plain } });
}

/** Remember who this device sat as, so the next game opens on the same seat. */
export function rememberSeat(data: GameData, id: string): void {
  const now = read(data);
  if (![...(data.family ?? []), ...(data.readyCast ?? [])].some((f) => f.id === id)) return;
  store(STORE.cast, { v: 1, last: id, k: now.k });
}
