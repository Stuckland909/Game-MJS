import { z } from 'zod';
import { callingsSchema } from './calling';

/** One recorded win, as the Hall of Commanders stores it. It carries what a replay needs to confirm it. */
export const scoreSchema = z.object({
  missionId: z.string().max(40),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  total: z.number().int().min(0).max(4000),
  seed: z.number().int().nonnegative(),
  rulesVersion: z.number().int(),
  log: z.array(z.unknown()).max(60),
  name: z.string().max(20),
  race: z.string().max(40),
  className: z.string().max(40),
  specialisation: z.string().max(40).nullable(),
  level: z.number().int().min(1).max(20),
  sheet: z.unknown().optional(),
  party: z.array(z.string().max(40)).max(9).optional(),
  /** The race and class the player chose for each companion who chooses. A replay needs them. */
  callings: callingsSchema.optional(),
  /** The Chronicler's choice taken and the wager accepted. A replay needs both. */
  choice: z.string().max(40).optional(),
  gambit: z.string().max(40).optional(),
  /** True when the bot fought the battle for the commander. Such a score is halved. */
  simulated: z.boolean().optional(),
  /** The Weekly Dispatch this score was won on, as year and ISO week: 2026-W49. */
  week: z.string().regex(/^\d{4}-W\d{2}$/).optional(),
  /** True when the score arrived by a score code from another device. */
  shared: z.boolean().optional(),
  date: z.string().max(40),
});
export type ScoreEntry = z.infer<typeof scoreSchema>;

export const MAX_SCORES = 100;

/** Read stored scores. The data is untrusted, so each entry must pass the schema. Bad entries are dropped. */
export function parseScores(raw: unknown): ScoreEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ScoreEntry[] = [];
  for (const item of raw.slice(-MAX_SCORES * 2)) {
    const r = scoreSchema.safeParse(item);
    if (r.success) out.push(r.data);
  }
  return out.slice(-MAX_SCORES);
}

/** Classes that appear on the board, for the filter. */
export function classesOnBoard(scores: readonly ScoreEntry[]): string[] {
  return [...new Set(scores.map((s) => s.className))].sort();
}

const byClass = (scores: readonly ScoreEntry[], classId?: string): ScoreEntry[] => scores.filter((s) => !s.week && (!classId || s.className === classId));

/** Best scores for one mission, highest first. */
export function missionBoard(scores: readonly ScoreEntry[], missionId: string, classId?: string, limit = 5): ScoreEntry[] {
  return byClass(scores, classId)
    .filter((s) => s.missionId === missionId)
    .sort((a, b) => b.total - a.total || a.date.localeCompare(b.date))
    .slice(0, limit);
}

export interface CampaignRow {
  name: string;
  className: string;
  total: number;
  missions: number;
}

/** Campaign standing: each commander's best score on every mission, added up. */
export function campaignBoard(scores: readonly ScoreEntry[], missionIds: readonly string[], classId?: string, limit = 5): CampaignRow[] {
  const best = new Map<string, Map<string, number>>();
  const who = new Map<string, { name: string; className: string }>();
  for (const s of byClass(scores, classId)) {
    if (!missionIds.includes(s.missionId)) continue;
    const id = `${s.name}\u0000${s.className}`;
    who.set(id, { name: s.name, className: s.className });
    const mine = best.get(id) ?? new Map<string, number>();
    mine.set(s.missionId, Math.max(mine.get(s.missionId) ?? 0, s.total));
    best.set(id, mine);
  }
  return [...best.entries()]
    .map(([id, m]) => ({ ...(who.get(id) ?? { name: '', className: '' }), total: [...m.values()].reduce((a, b) => a + b, 0), missions: m.size }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** Best scores for one Weekly Dispatch, one row per commander, highest first. */
export function weekBoard(scores: readonly ScoreEntry[], week: string, limit = 10): ScoreEntry[] {
  const best = new Map<string, ScoreEntry>();
  for (const s of scores) {
    if (s.week !== week) continue;
    const id = `${s.name}\u0000${s.className}`;
    const held = best.get(id);
    if (!held || s.total > held.total) best.set(id, s);
  }
  return [...best.values()].sort((a, b) => b.total - a.total || a.date.localeCompare(b.date)).slice(0, limit);
}

/** Two entries are the same battle when the commander, the field, the seed and the score all match. */
export function sameScore(a: ScoreEntry, b: ScoreEntry): boolean {
  return a.missionId === b.missionId && a.seed === b.seed && a.name === b.name && a.total === b.total && a.difficulty === b.difficulty && (a.week ?? '') === (b.week ?? '');
}
