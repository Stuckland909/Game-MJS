import { z } from 'zod';
import { key, neighbours, offsetToAxial } from './hex';
import { hashSeed, Rng } from './rng';
import { missionSchema, type MissionData } from './schemas';

/**
 * Skirmish mode: a battle on ground no one has drawn before.
 * The whole mission comes from a seed and a level, so the same pair always gives the same field.
 * That lets a saved battle, a replay or a score code rebuild it from its id alone.
 */
export const SKIRMISH_PREFIX = 'skirmish:';
const COLS = 7;
const ROWS = 9;

export const hpRow = z.object({ from: z.number().int().min(1).max(20), easy: z.number().min(0.3).max(3), normal: z.number().min(0.3).max(3), hard: z.number().min(0.3).max(3) });
const kindText = z.object({ title: z.string(), briefing: z.array(z.string()).min(1), objective: z.string(), win: z.string(), loss: z.string() });
export const skirmishSchema = z.object({
  foes: z.array(z.object({ id: z.string(), from: z.number().int().min(1).max(20), line: z.enum(['front', 'back']), max: z.number().int().min(1).optional() })).min(2),
  leaders: z.array(z.object({ id: z.string(), from: z.number().int().min(1).max(20) })).min(1),
  /** Enemy HP by the commander's level: the last row at or below the level applies. */
  enemyHp: z.array(hpRow).min(1),
  placeFirst: z.array(z.string()).min(1),
  placeSecond: z.array(z.string()).min(1),
  honour: z.string(),
  principle: z.string(),
  kinds: z.object({ rout: kindText, capture: kindText }),
  optional: z.object({ noLosses: z.string(), swift: z.string(), spare: z.string() }),
  hero: z.string(),
  /** Wild beasts that may be met on a field, each with the level a tamer needs. */
  wild: z.array(z.object({ id: z.string(), level: z.number().int().min(1).max(20), dragon: z.boolean().optional() })).optional(),
});
export type SkirmishText = z.infer<typeof skirmishSchema>;

export const skirmishId = (seed: number, level: number): string => `${SKIRMISH_PREFIX}${seed}:${level}`;
export const isSkirmish = (id: string): boolean => id.startsWith(SKIRMISH_PREFIX);

export function parseSkirmishId(id: string): { seed: number; level: number } | undefined {
  const m = /^skirmish:(\d{1,10}):(\d{1,2})$/.exec(id);
  if (!m) return undefined;
  const seed = Number(m[1]);
  const level = Number(m[2]);
  return seed <= 0xffffffff && level >= 1 && level <= 20 ? { seed, level } : undefined;
}

/** Where each side stands. These hexes are always open ground. */
export const PARTY: [number, number][] = [[3, 7], [2, 7], [4, 7], [3, 8]];
export const HOME: [number, number] = [3, 8];
export const CAMP: [number, number] = [3, 0];
export const LEADER: [number, number] = [3, 1];
export const FRONT: [number, number][] = [[2, 2], [4, 2], [3, 2], [1, 2], [5, 2]];
export const BACK: [number, number][] = [[2, 1], [4, 1], [1, 0], [5, 0]];
const KEEP_CLEAR: [number, number][] = [...PARTY, HOME, CAMP, LEADER, ...FRONT, ...BACK];

export const fill = (text: string, vars: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');

/** Scatter terrain, keep every start hex open, and make sure the two camps are joined by passable ground. */
export function drawMap(rng: Rng): string[] {
  const clear = new Set(KEEP_CLEAR.map(([c, r]) => `${c},${r}`));
  for (let attempt = 0; attempt < 30; attempt++) {
    const grid: string[][] = [];
    for (let r = 0; r < ROWS; r++) {
      const row: string[] = [];
      for (let c = 0; c < COLS; c++) {
        if (clear.has(`${c},${r}`)) {
          row.push('.');
          continue;
        }
        const roll = rng.next();
        // The middle of the field is rougher than the camps at either end.
        const rough = r >= 2 && r <= 6 ? 1 : 0.5;
        row.push(roll < 0.13 * rough ? 'f' : roll < 0.23 * rough ? 'h' : roll < 0.33 * rough ? 'b' : roll < 0.39 * rough ? '#' : roll < 0.46 * rough ? '~' : '.');
      }
      grid.push(row);
    }
    // Flood from the party's home across passable ground. Every start hex must be reached.
    const open = new Set<string>();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r]![c] !== '#' && grid[r]![c] !== '~') open.add(key(offsetToAxial(c, r)));
    const seen = new Set<string>([key(offsetToAxial(HOME[0], HOME[1]))]);
    const queue = [offsetToAxial(HOME[0], HOME[1])];
    while (queue.length) {
      for (const n of neighbours(queue.pop()!)) {
        const k = key(n);
        if (open.has(k) && !seen.has(k)) {
          seen.add(k);
          queue.push(n);
        }
      }
    }
    if (KEEP_CLEAR.every(([c, r]) => seen.has(key(offsetToAxial(c, r))))) return grid.map((row) => row.join(''));
  }
  // Thirty failures in a row is close to impossible. Open ground is always playable.
  return Array.from({ length: ROWS }, () => '.'.repeat(COLS));
}

/** Build a skirmish from a seed and the commander's level. The enemy fights at that level. */
export function generateSkirmish(text: SkirmishText, rewardIds: readonly string[], quoteIds: readonly string[], seed: number, level: number): MissionData {
  const rng = new Rng(hashSeed('skirmish', seed, level));
  const place = `${rng.pick(text.placeFirst)}${rng.pick(text.placeSecond)}`;
  const kind: 'rout' | 'capture' = rng.next() < 0.65 ? 'rout' : 'capture';
  const words = text.kinds[kind];
  const map = drawMap(rng);

  // The band: a leader, then a front line and a back line drawn from what the Company fields at this level.
  const leader = [...text.leaders].filter((l) => l.from <= level).sort((a, b) => b.from - a.from)[0] ?? text.leaders[0]!;
  const pool = text.foes.filter((f) => f.from <= level);
  const size = 4 + (level >= 7 ? 1 : 0) + (rng.next() < 0.5 ? 1 : 0);
  const counts = new Map<string, number>();
  const front = [...FRONT];
  const back = [...BACK];
  const enemies: MissionData['enemies'] = [{ templateId: leader.id, at: LEADER }];
  for (let i = 0; i < size; i++) {
    // Alternate lines so every band has both a wall and something behind it.
    const want = i % 2 === 0 ? 'front' : 'back';
    const options = pool.filter((f) => f.line === want && (counts.get(f.id) ?? 0) < (f.max ?? 9));
    const pickFrom = options.length ? options : pool;
    // Newer troops are more likely than the brigands of the first chapter.
    const weights = pickFrom.map((f) => 1 + f.from);
    let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
    let chosen = pickFrom[0]!;
    for (let j = 0; j < pickFrom.length; j++) {
      roll -= weights[j]!;
      if (roll <= 0) {
        chosen = pickFrom[j]!;
        break;
      }
    }
    const at = (chosen.line === 'front' ? front.shift() : back.shift()) ?? front.shift() ?? back.shift();
    if (!at) break;
    counts.set(chosen.id, (counts.get(chosen.id) ?? 0) + 1);
    enemies.push({ templateId: chosen.id, at, ...(i >= 4 ? { minDifficulty: 'normal' as const } : {}) });
  }

  const maxTurns = 16;
  const swift = 10;
  const rewards = [...rewardIds];
  const three: string[] = [];
  while (three.length < 3 && rewards.length) three.push(rewards.splice(rng.int(rewards.length), 1)[0]!);
  const hp = [...text.enemyHp].filter((row) => row.from <= level).sort((a, b) => b.from - a.from)[0] ?? text.enemyHp[0]!;
  const twistRoll = rng.next();
  // One field in two holds a wild beast in the middle ground. Its own dice keep older fields as they were.
  const wildRng = new Rng(hashSeed('wild', seed, level));
  const known = (text.wild ?? []).filter((w) => w.level <= level + 4);
  const clear = new Set(KEEP_CLEAR.map(([c, r]) => `${c},${r}`));
  const lairs: [number, number][] = [];
  for (let r = 3; r <= 5; r++) for (let c = 0; c < COLS; c++) if (!clear.has(`${c},${r}`) && map[r]![c] !== '#' && map[r]![c] !== '~') lairs.push([c, r]);
  const beast = known.length && lairs.length && wildRng.next() < 0.5 ? wildRng.pick(known) : undefined;
  const lair = beast ? wildRng.pick(lairs) : undefined;
  const mission = {
    id: skirmishId(seed, level),
    order: 99,
    level,
    chapter: 'Skirmish',
    chapterTitle: 'Uncharted Ground',
    title: fill(words.title, { place }),
    place,
    honour: text.honour,
    principle: text.principle,
    ...(quoteIds.length ? { quoteId: rng.pick(quoteIds) } : {}),
    briefing: words.briefing.map((l) => fill(l, { place })),
    maxTurns,
    map,
    party: PARTY.map((at, i) => (i === 0 ? { templateId: 'wizard-apprentice', hero: true, at } : { templateId: ['justine', 'ethan', 'kenny'][i - 1]!, at })),
    enemies,
    supply: [
      { id: 'home', side: 'player' as const, at: HOME, capturable: false },
      { id: 'camp', side: 'enemy' as const, at: CAMP, capturable: true },
    ],
    objectives: [
      kind === 'rout' ? { id: 'rout', text: words.objective, kind: 'rout' as const, optional: false } : { id: 'camp', text: words.objective, kind: 'capture' as const, optional: false, target: 'camp' },
      { id: 'hero', text: text.hero, kind: 'hero-survives' as const, optional: false },
      { id: 'no-losses', text: text.optional.noLosses, kind: 'no-losses' as const, optional: true },
      kind === 'rout' ? { id: 'swift', text: fill(text.optional.swift, { turns: String(swift) }), kind: 'turn-limit' as const, value: swift, optional: true } : { id: 'spare', text: text.optional.spare, kind: 'spare' as const, value: 2, optional: true },
    ],
    art: kind === 'rout' ? ('focus' as const) : ('capture' as const),
    enemyHp: { easy: hp.easy, normal: hp.normal, hard: hp.hard },
    ...(three.length === 3 ? { rewards: three } : {}),
    ...(beast && lair ? { wild: [{ templateId: beast.id, at: lair, level: beast.level, ...(beast.dragon ? { dragon: true } : {}) }] } : {}),
    // One battle in three has weather or a failing light.
    ...(twistRoll < 0.17 ? { twist: { kind: 'storm' as const, turn: 5, turns: 2 } } : twistRoll < 0.34 ? { twist: { kind: 'nightfall' as const, turn: 6 } } : {}),
    debrief: { win: fill(words.win, { place }), loss: fill(words.loss, { place }) },
  };
  return missionSchema.parse(mission);
}
