import { z } from 'zod';
import { gambitSchema } from './wager';

const lines = z.array(z.string().min(1)).min(1);
const beatSchema = z.object({
  any: lines,
  class: z.record(z.string(), lines).optional(),
  race: z.record(z.string(), lines).optional(),
  style: z.record(z.string(), lines).optional(),
});
export type Beat = z.infer<typeof beatSchema>;

/** Every line the Chronicler speaks. All of it is written ahead of time in the content file. */
export const chroniclerSchema = z.object({
  name: z.string(),
  beats: z.record(z.string(), beatSchema),
  wins: z.record(z.string(), lines),
  pattern: z.record(z.string(), z.string()),
  styleTitle: z.string(),
  loss: lines,
  asides: z.record(z.string(), lines),
  companions: z.record(z.string(), lines),
  reportOpen: lines,
  letterHandover: z.string(),
  letterIntro: z.string(),
  /** Wagers offered before a battle, and what the Chronicler says when one is won or lost. */
  gambits: z.array(gambitSchema),
  gambitWon: lines,
  gambitLost: lines,
  /** Said above the reports of a battle the commander had simulated. */
  simulated: lines,
  /** Said when a duel ends, and when a shared command wins or loses. */
  duel: z.object({ won: lines, drawn: lines }),
  /** `wonMany` and `lostMany` are for three or four commanders, with {count} as a word. `wonLosses` is a won field where commanders fell, with {fallen} as their names. */
  coop: z.object({ won: lines, lost: lines, wonMany: lines, lostMany: lines, wonLosses: lines }),
  /** The Weekly Dispatch: the announcement, the word on who leads, and the word when no one has scored. */
  dispatch: z.object({ announce: lines, leader: lines, empty: lines }),
  /** A dungeon: at the door, between rooms, at the boss's fall and when the delve fails. */
  dungeon: z.object({ enter: lines, deeper: lines, cleared: lines, lost: lines }),
  /** Said when a rare combat mount joins the company. */
  rareMount: lines,
  /** The travel map: a march on foot, a march on a mount, and a portal. */
  travel: z.object({ foot: lines, mounted: lines, portal: lines }),
  /** The lines for each twist: the warning, the arrival and, for a storm, the end. */
  twists: z.record(z.string(), z.object({ warning: z.string(), arrives: z.string(), ends: z.string().optional() })),
});
export type ChroniclerLines = z.infer<typeof chroniclerSchema>;

/** Who the Chronicler is speaking to. Decides which variant of a line is used. */
export interface Listener {
  classId?: string;
  raceId?: string;
  style?: string;
}

/** Variants that fit the listener come first: play style, then class, then race, then the general lines. */
export function variants(beat: Beat, who: Listener): string[] {
  return [
    ...((who.style && beat.style?.[who.style]) || []),
    ...((who.classId && beat.class?.[who.classId]) || []),
    ...((who.raceId && beat.race?.[who.raceId]) || []),
    ...beat.any,
  ];
}

/** One line for a story beat. The counter n walks through the variants so repeats differ. */
export function beatLine(c: ChroniclerLines, id: string, who: Listener, n = 0): string {
  const beat = c.beats[id];
  if (!beat) return '';
  const pool = variants(beat, who);
  return pool[Math.abs(n) % pool.length] ?? '';
}

export function pick(list: readonly string[] | undefined, n = 0): string {
  return list?.length ? (list[Math.abs(n) % list.length] ?? '') : '';
}

/** Sentences in a line, for the three-sentence limit. */
export function sentenceCount(text: string): number {
  return text.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length;
}
