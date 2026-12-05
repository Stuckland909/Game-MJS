import { hashSeed } from './rng';
import type { MissionData } from './schemas';
import type { Difficulty } from './types';

/**
 * The Weekly Dispatch: one battle a week, the same for every player.
 * The field and the seed come from the ISO year and week number alone, so no server is needed.
 */
export const DISPATCH_DIFFICULTY: Difficulty = 'normal';

/** ISO 8601 week: weeks start on Monday, and week 1 holds the year's first Thursday. */
export function isoWeek(date: Date): { year: number; week: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return { year: d.getUTCFullYear(), week: Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7) };
}

export function weekId(date: Date): string {
  const { year, week } = isoWeek(date);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export interface Dispatch {
  week: string;
  mission: MissionData;
  seed: number;
  difficulty: Difficulty;
}

/** The battle for a week. Missions take turns in order, and the seed is fixed by the week. */
export function dispatchFor(missions: readonly MissionData[], week: string): Dispatch | undefined {
  const m = /^(\d{4})-W(\d{2})$/.exec(week);
  if (!m || missions.length === 0) return undefined;
  const year = Number(m[1]);
  const n = Number(m[2]);
  if (n < 1 || n > 53) return undefined;
  // The offset starts the cycle on the first mission in week 50 of 2026, the week the game was given.
  const mission = missions[(year * 53 + n + 1) % missions.length]!;
  return { week, mission, seed: hashSeed('dispatch', year, n) >>> 1, difficulty: DISPATCH_DIFFICULTY };
}
