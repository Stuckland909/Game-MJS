import { z } from 'zod';
import type { GameOptions, PartyMember } from './game';
import { hashSeed, Rng } from './rng';
import { missionSchema, type MissionData } from './schemas';
import { BACK, CAMP, drawMap, fill, FRONT, HOME, hpRow, LEADER, PARTY } from './skirmish';
import type { Difficulty, GameState } from './types';

/**
 * Dungeons. A dungeon is three linked battles and then a boss. Nothing heals between rooms:
 * every wound, every fallen companion and every spent potion is carried into the next room.
 * A room is built from the dungeon, a seed, a level and its number, so its id alone rebuilds it.
 */
export const DUNGEON_PREFIX = 'dungeon:';
/** Three rooms, then the boss. */
export const ROOM_COUNT = 4;
export const BOSS_ROOM = ROOM_COUNT - 1;
const MAX_ITEMS = 6;

const mult = z.object({ easy: z.number().min(0.2).max(3), normal: z.number().min(0.2).max(3), hard: z.number().min(0.2).max(3) });
const roomText = z.object({ title: z.string(), briefing: z.array(z.string()).min(1), win: z.string() });
export const dungeonSchema = z.object({
  id: z.string().regex(/^[a-z][a-z-]{2,23}$/),
  name: z.string(),
  /** The level a commander needs to enter. */
  from: z.number().int().min(1).max(20),
  about: z.string(),
  foes: z.array(z.object({ id: z.string(), line: z.enum(['front', 'back']), max: z.number().int().min(1).optional() })).min(2),
  rooms: z.array(roomText).length(BOSS_ROOM),
  boss: z.object({ templateId: z.string(), briefing: z.array(z.string()).min(1), win: z.string() }),
  honour: z.string(),
  loss: z.string(),
  /** The three pieces the boss guards. */
  rewards: z.array(z.string().max(40)).length(3),
  /** Enemy HP for this dungeon, on top of the shared scale. */
  hp: z.number().min(0.2).max(4).optional(),
  /** Enemy HP for one hero class, on top of the dungeon's own. Each class meets a fair delve. */
  hpByClass: z.record(z.string(), mult.partial()).optional(),
});
export type Dungeon = z.infer<typeof dungeonSchema>;

export const dungeonsSchema = z.object({
  hero: z.string(),
  rout: z.string(),
  bossObjective: z.string(),
  noLosses: z.string(),
  principle: z.string(),
  /** Enemy HP in the three rooms and in the boss room, on top of the level's own row. */
  enemyHp: mult,
  bossHp: mult,
  dungeons: z.array(dungeonSchema).min(1),
});
export type DungeonText = z.infer<typeof dungeonsSchema>;

export const roomId = (dungeonId: string, seed: number, level: number, room: number): string => `${DUNGEON_PREFIX}${dungeonId}:${seed}:${level}:${room}`;
export const isDungeon = (id: string): boolean => id.startsWith(DUNGEON_PREFIX);
/** The key a dungeon's best clear is kept under. */
export const clearKey = (dungeonId: string): string => `${DUNGEON_PREFIX}${dungeonId}`;

export function parseRoomId(id: string): { dungeonId: string; seed: number; level: number; room: number } | undefined {
  const m = /^dungeon:([a-z][a-z-]{2,23}):(\d{1,10}):(\d{1,2}):(\d)$/.exec(id);
  if (!m) return undefined;
  const seed = Number(m[2]);
  const level = Number(m[3]);
  const room = Number(m[4]);
  return seed <= 0xffffffff && level >= 1 && level <= 20 && room < ROOM_COUNT ? { dungeonId: m[1]!, seed, level, room } : undefined;
}

/** Build one room. Rooms one to three hold a watch. The fourth holds the boss and its guard. */
export function buildRoom(text: DungeonText, hpRows: readonly z.infer<typeof hpRow>[], bossName: string, def: Dungeon, seed: number, level: number, room: number): MissionData {
  const rng = new Rng(hashSeed('dungeon', def.id, seed, level, room));
  const map = drawMap(rng);
  const boss = room === BOSS_ROOM;
  const front = [...FRONT];
  const back = [...BACK];
  const counts = new Map<string, number>();
  const enemies: MissionData['enemies'] = [];
  // The watch grows room by room. The boss keeps a small guard, and a larger one on hard.
  const size = boss ? 3 : 4 + (room >= 1 ? 1 : 0);
  if (boss) enemies.push({ templateId: def.boss.templateId, at: LEADER });
  for (let i = 0; i < size; i++) {
    const want = i % 2 === 0 ? 'front' : 'back';
    const options = def.foes.filter((f) => f.line === want && (counts.get(f.id) ?? 0) < (f.max ?? 9));
    const pickFrom = options.length ? options : def.foes;
    const chosen = rng.pick(pickFrom);
    const at = (chosen.line === 'front' ? front.shift() : back.shift()) ?? front.shift() ?? back.shift();
    if (!at) break;
    counts.set(chosen.id, (counts.get(chosen.id) ?? 0) + 1);
    const last = i === size - 1;
    enemies.push({ templateId: chosen.id, at, ...(last ? { minDifficulty: boss ? ('hard' as const) : ('normal' as const) } : {}) });
  }
  const row = [...hpRows].filter((r) => r.from <= level).sort((a, b) => b.from - a.from)[0] ?? hpRows[0]!;
  const scale = boss ? text.bossHp : text.enemyHp;
  const words = boss ? def.boss : def.rooms[room]!;
  const base = (d: Difficulty, forClass = 1): number => Math.max(0.3, Math.min(3, Math.round(row[d] * scale[d] * (def.hp ?? 1) * forClass * 1000) / 1000));
  const mission = {
    id: roomId(def.id, seed, level, room),
    order: 98,
    level,
    chapter: 'Dungeon',
    chapterTitle: def.name,
    title: boss ? bossName : words && 'title' in words ? words.title : def.name,
    place: def.name,
    honour: def.honour,
    principle: text.principle,
    briefing: words.briefing,
    maxTurns: boss ? 18 : 14,
    map,
    party: PARTY.map((at, i) => (i === 0 ? { templateId: 'wizard-apprentice', hero: true, at } : { templateId: ['justine', 'ethan', 'kenny'][i - 1]!, at })),
    enemies,
    supply: [
      { id: 'home', side: 'player' as const, at: HOME, capturable: false },
      { id: 'camp', side: 'enemy' as const, at: CAMP, capturable: false },
    ],
    objectives: [
      { id: 'rout', text: boss ? fill(text.bossObjective, { boss: bossName }) : text.rout, kind: 'rout' as const, optional: false },
      { id: 'hero', text: text.hero, kind: 'hero-survives' as const, optional: false },
      { id: 'no-losses', text: text.noLosses, kind: 'no-losses' as const, optional: true },
    ],
    art: boss ? ('mastery' as const) : ('focus' as const),
    enemyHp: { easy: base('easy'), normal: base('normal'), hard: base('hard') },
    ...(def.hpByClass
      ? { enemyHpByClass: Object.fromEntries(Object.entries(def.hpByClass).map(([cls, m]) => [cls, { easy: base('easy', m.easy), normal: base('normal', m.normal), hard: base('hard', m.hard) }])) }
      : {}),
    // Every class is offered a tank, a striker and a healer. Nothing mends between rooms, so the healer matters.
    keepParty: true,
    ...(boss ? { rewards: def.rewards } : {}),
    debrief: { win: words.win, loss: def.loss },
  };
  return missionSchema.parse(mission);
}

/** A delve in progress. It lives on the commander until the dungeon is cleared, lost or abandoned. */
export const runSchema = z.object({
  id: z.string().max(24),
  seed: z.number().int().min(0).max(0xffffffff),
  level: z.number().int().min(1).max(20),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  /** The room to fight next: 0 to 3. */
  room: z.number().int().min(0).max(BOSS_ROOM),
  /** The companions, fixed when the first room is entered. */
  party: z.array(z.string().max(40)).max(9).optional(),
  /** The share of full HP each party slot holds, hero first. Zero is down. */
  hp: z.array(z.number().min(0).max(1)).max(10),
  /** What each slot still carries. */
  items: z.array(z.array(z.string().max(40)).max(MAX_ITEMS)).max(10).optional(),
  /** The score of each room won so far. */
  scores: z.array(z.number().int().min(0).max(4000)).max(ROOM_COUNT),
});
export type Run = z.infer<typeof runSchema>;

export function startRun(dungeonId: string, seed: number, level: number, difficulty: Difficulty): Run {
  return { id: dungeonId, seed: seed >>> 0, level, difficulty, room: 0, hp: [], scores: [] };
}

export const runRoomId = (run: Run): string => roomId(run.id, run.seed, run.level, run.room);

/** Send the party into a room as the last one left it: wounds, losses and what is left in the packs. */
export function carryInto(run: Run, opts: GameOptions): GameOptions {
  if (!opts.party || run.room === 0 || run.hp.length === 0) return opts;
  const party: PartyMember[] = opts.party.map((member, i) => {
    const share = run.hp[i];
    if (share === undefined) return member;
    if (share <= 0) return { ...member, out: true };
    const { items: _fresh, ...rest } = member;
    void _fresh;
    const packed = run.items?.[i];
    return { ...rest, hp: share, ...(packed?.length ? { items: [...packed] } : {}) };
  });
  return { ...opts, party };
}

/**
 * Close a room that was won. The party's state is read from the end of the battle and the run
 * moves to the next room. After the boss the run is over and undefined comes back.
 */
export function afterRoom(run: Run, state: GameState, partySize: number, score: number, party?: readonly string[]): Run | undefined {
  if (state.outcome !== 'victory') return undefined;
  const scores = [...run.scores, Math.max(0, Math.min(4000, Math.round(score)))];
  if (run.room >= BOSS_ROOM) return undefined;
  const before = run.hp.length ? run.hp : Array.from({ length: partySize }, () => 1);
  const hp = before.map(() => 0);
  const items: string[][] = before.map(() => []);
  // Members who took the field hold ids p0, p1 and so on, in party order. Summons come later and do not count.
  let fielded = 0;
  before.forEach((share, slot) => {
    if (run.room > 0 && share <= 0) return;
    const u = state.units.find((x) => x.id === `p${fielded}` && x.side === 'player' && !x.summonerId);
    fielded++;
    if (!u || u.state !== 'active') return;
    hp[slot] = Math.max(0.01, Math.min(1, Math.round((u.hp / u.maxHp) * 1000) / 1000));
    items[slot] = (u.items ?? []).slice(0, MAX_ITEMS);
  });
  return { ...run, room: run.room + 1, hp, items, scores, ...(run.party ? {} : party ? { party: [...party] } : {}) };
}

/** The total a cleared dungeon scores: the four rooms together. */
export const runTotal = (scores: readonly number[]): number => scores.reduce((a, b) => a + b, 0);
