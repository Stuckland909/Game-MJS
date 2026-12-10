import { gameData } from '../config';
import { followPath } from '../core/character';
import { emptySlots, markNewStart, migrateStored, parseSlots, type Profile, type Slots } from '../core/save';

/** Every key the game writes to localStorage. Each is versioned. */
export const STORE = {
  settings: 'mg.settings.v1',
  slots: 'mg.slots.v1',
  seenDedication: 'mg.seenDedication.v1',
  scores: 'mg.scores.v2',
  post: 'mg.post.v1',
  bands: 'mg.bands.v1',
  /** Shared play: what this device last played each of the family as. */
  cast: 'mg.cast.v1',
};

/** Read one key. Text stored before 9 December 2026 holds the first id of the Dragonblood, and `migrateStored` rewrites it before the parse. */
export function load<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(migrateStored(raw)) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function store(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the game still plays */
  }
}

let cache: Slots | undefined;

/** The three save slots. Stored data is treated as untrusted and checked against the schema and the rules. */
export function slots(): Slots {
  if (!cache) cache = parseSlots(gameData, load<unknown>(STORE.slots, null));
  return cache;
}

export function activeProfile(): Profile | undefined {
  const s = slots();
  return s.slots[s.active] ?? undefined;
}

export function writeProfile(index: number, profile: Profile | null, makeActive = true): void {
  const s = slots();
  // A path declared at the start is taken up as level 10 is reached.
  s.slots[index] = profile ? { ...markNewStart(profile), sheet: followPath(gameData, profile.sheet) } : profile;
  if (makeActive && profile) s.active = index;
  store(STORE.slots, s);
}

export function setActive(index: number): void {
  const s = slots();
  if (s.slots[index]) {
    s.active = index;
    store(STORE.slots, s);
  }
}

export function firstEmptySlot(): number {
  return slots().slots.findIndex((p) => p === null);
}

/** For tests and a full reset. */
export function resetSlotsCache(): void {
  cache = undefined;
}

export { emptySlots };
