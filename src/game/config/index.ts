import { z } from 'zod';
import { chroniclerSchema, type ChroniclerLines } from '../core/chronicler';
import { backgroundSchema, classSchema, companionSchema, gearSchema, lootSchema, raceSchema, traitSchema, type Companion, type GameData } from '../core/character';
import { itemsSchema, missionSchema, unitTemplatesSchema, type MissionData } from '../core/schemas';
import type { Content } from '../core/game';
import { artManifestSchema, type ArtManifest } from '../core/portraits';
import { buildRoom, dungeonsSchema, parseRoomId, type Dungeon, type DungeonText } from '../core/dungeon';
import { droppable } from '../core/mounts';
import { generateSkirmish, parseSkirmishId, skirmishSchema, type SkirmishText } from '../core/skirmish';
import quotesRaw from './quotes.json';
import skirmishRaw from './skirmish.json';
import dungeonsRaw from './dungeons.json';
import backgroundsRaw from './backgrounds.json';
import artManifestRaw from './art-manifest.json';
import chroniclerRaw from './chronicler.json';
import flagsRaw from './flags.json';
import classesRaw from './classes.json';
import druidRaw from './classes/druid.json';
import rogueRaw from './classes/rogue.json';
import clericRaw from './classes/cleric.json';
import paladinRaw from './classes/paladin.json';
import monkRaw from './classes/monk.json';
import berserkerRaw from './classes/berserker.json';
import callingsRaw from './callings.json';
import companionsRaw from './companions.json';
import gearRaw from './gear.json';
import itemsRaw from './items.json';
import racesRaw from './races.json';
import rewardsRaw from './rewards.json';
import traitsRaw from './traits.json';
import unitsRaw from './units.json';
import m1 from './missions/m1-laying-plans.json';
import m2 from './missions/m2-attack-by-stratagem.json';
import m3 from './missions/m3-weak-points-and-strong.json';
import m4 from './missions/m4-manoeuvring.json';
import m5 from './missions/m5-terrain.json';
import m6 from './missions/m6-the-use-of-spies.json';
import m7 from './missions/m7-the-nine-situations.json';
import m8 from './missions/m8-waging-war.json';
import m9 from './missions/m9-tactical-dispositions.json';
import m10 from './missions/m10-energy.json';
import m11 from './missions/m11-variation-of-tactics.json';
import m12 from './missions/m12-the-army-on-the-march.json';
import m13 from './missions/m13-the-attack-by-fire.json';
import duelRaw from './missions/duel.json';
import tutorialRaw from './missions/tutorial.json';

const templates = unitTemplatesSchema.parse(unitsRaw);

/** Ready-made units and consumables. The hero's own template is built per battle from the character sheet. */
export const content: Content = {
  templates: Object.fromEntries(templates.map((t) => [t.id, t])),
  items: itemsSchema.parse(itemsRaw),
};

/** Everything the character creator and the character sheet draw on. */
export const gameData: GameData = {
  // A player picks from the peoples that are not held in reserve.
  races: z.array(raceSchema).parse(racesRaw).filter((r) => !r.reserved),
  reservedRaces: z.array(raceSchema).parse(racesRaw).filter((r) => r.reserved),
  // The first nine classes share one file. Each later class has a file of its own under classes/.
  classes: z.array(classSchema).parse([...classesRaw, druidRaw, rogueRaw, clericRaw, paladinRaw, monkRaw, berserkerRaw]),
  traits: z.array(traitSchema).parse(traitsRaw),
  backgrounds: z.array(backgroundSchema).parse(backgroundsRaw),
  gear: gearSchema.parse(gearRaw),
  loot: lootSchema.parse(rewardsRaw),
  // The companions who choose their race and class at the start of a game, each with the ability they keep.
  family: z
    .array(companionSchema)
    .parse(companionsRaw.roster)
    .filter((c) => c.chooses)
    .map((c) => ({ id: c.templateId, gift: c.gift, starter: c.starter })),
  // A ready-made companion with a calling of their own can command in shared play. Nobody chooses for them.
  readyCast: z
    .array(companionSchema)
    .parse(companionsRaw.roster)
    .filter((c) => !c.chooses && !!c.starter)
    .map((c) => ({ id: c.templateId, gift: c.gift, starter: c.starter })),
  companionStrength: z.object({ _note: z.string().optional(), strength: z.record(z.string().max(30), z.number().min(0.3).max(2)) }).parse(callingsRaw).strength,
};
for (const id of Object.keys(gameData.companionStrength ?? {})) if (!gameData.classes.some((c) => c.id === id)) throw new Error(`callings.json sets a strength for an unknown class: ${id}`);

for (const r of gameData.loot.items) if (gameData.loot.items.filter((x) => x.id === r.id).length > 1) throw new Error(`Gear ${r.id} is listed twice`);

export const missions: MissionData[] = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13].map((m) => missionSchema.parse(m)).sort((a, b) => a.order - b.order);
/** The first book: seven missions that end with the letter. The second book opens after it. */
export const bookOne: MissionData[] = missions.filter((m) => (m.book ?? 1) === 1);
export const bookTwo: MissionData[] = missions.filter((m) => m.book === 2);
for (const m of missions) for (const w of m.wild ?? []) if (!content.templates[w.templateId]) throw new Error(`Mission ${m.id} holds an unknown wild beast: ${w.templateId}`);

for (const m of missions) for (const id of m.rewards ?? []) if (!droppable(gameData).some((r) => r.id === id)) throw new Error(`Mission ${m.id} offers unknown or rare gear: ${id}`);

/**
 * The painted cast: which file shows which race, class, companion and guide. It came with the art pack,
 * so it is checked like any other content file before a screen reads it.
 */
export const artManifest: ArtManifest = artManifestSchema.parse(artManifestRaw);
for (const [id, s] of Object.entries(artManifest.subjects)) {
  if (!gameData.races.some((r) => r.id === s.race)) throw new Error(`Art subject ${id} names an unknown race: ${s.race}`);
  if (!gameData.classes.some((c) => c.id === s.class)) throw new Error(`Art subject ${id} names an unknown class: ${s.class}`);
}
for (const r of gameData.races) for (const c of r.kin?.classes ?? []) if (!gameData.classes.some((x) => x.id === c)) throw new Error(`${r.name} names an unknown kindred calling: ${c}`);
for (const id of Object.keys(artManifest.races)) if (!gameData.races.some((r) => r.id === id)) throw new Error(`The art manifest holds a tile for an unknown race: ${id}`);

/** Switches for work that ships dark until it passes its checks. */
export const flags = z.object({ _note: z.string().optional(), paintedCast: z.boolean() }).parse(flagsRaw);

/** The Chronicler's lines, checked on load. */
export const chronicler: ChroniclerLines = chroniclerSchema.parse(chroniclerRaw);

/** The practice battle behind the Tutorial button. It sits outside the campaign. */
export const tutorialMission: MissionData = missionSchema.parse(tutorialRaw);

/** The field for pass and play: two parties, one green. It sits outside the campaign. */
export const duelMission: MissionData = missionSchema.parse(duelRaw);

/** Companions the player may take into battle. Every entry must point at a real unit. */
export const roster: Companion[] = z.array(companionSchema).parse(companionsRaw.roster).filter((c) => !!content.templates[c.templateId]);

/** The words and the enemy roster for skirmish mode. Every unit named must exist. */
export const skirmishText: SkirmishText = skirmishSchema.parse(skirmishRaw);
for (const f of [...skirmishText.foes, ...skirmishText.leaders]) if (!content.templates[f.id]) throw new Error(`Skirmish fields an unknown unit: ${f.id}`);
for (const w of skirmishText.wild ?? []) if (!content.templates[w.id]) throw new Error(`An unknown beast runs wild: ${w.id}`);
// The wild beasts are part of the game's data: a tamer's choices are checked against them.
gameData.wild = skirmishText.wild ?? [];

/** A skirmish for a seed and a level. The same pair always gives the same field. */
export function makeSkirmish(seed: number, level: number): MissionData {
  return generateSkirmish(skirmishText, droppable(gameData).map((r) => r.id), Object.keys(quotesRaw.quotes), seed, level);
}

/** Dungeons: three linked rooms and a boss. Every foe, boss and reward must be one the game knows. */
export const dungeonText: DungeonText = dungeonsSchema.parse(dungeonsRaw);
export const dungeons: Dungeon[] = dungeonText.dungeons;
for (const d of dungeons) {
  for (const id of [...d.foes.map((f) => f.id), d.boss.templateId]) if (!content.templates[id]) throw new Error(`Dungeon ${d.id} fields an unknown unit: ${id}`);
  if (content.templates[d.boss.templateId]?.boss !== true) throw new Error(`Dungeon ${d.id} ends on a unit that is no boss: ${d.boss.templateId}`);
  for (const id of d.rewards) if (!droppable(gameData).some((r) => r.id === id)) throw new Error(`Dungeon ${d.id} offers unknown or rare gear: ${id}`);
}

/** One room of a dungeon for a seed and a level. The same four values always give the same room. */
export function makeRoom(dungeonId: string, seed: number, level: number, room: number): MissionData | undefined {
  const def = dungeons.find((d) => d.id === dungeonId);
  return def ? buildRoom(dungeonText, skirmishText.enemyHp, content.templates[def.boss.templateId]?.name ?? def.name, def, seed, level, room) : undefined;
}

/** Any mission by id: a campaign mission, the tutorial, or a skirmish or dungeon room rebuilt from the values in its id. */
export function findMission(id: string): MissionData | undefined {
  if (id === tutorialMission.id) return tutorialMission;
  const s = parseSkirmishId(id);
  if (s) return makeSkirmish(s.seed, s.level);
  const r = parseRoomId(id);
  if (r) return makeRoom(r.dungeonId, r.seed, r.level, r.room);
  return missions.find((x) => x.id === id);
}

export function getMission(id: string): MissionData {
  const m = id === tutorialMission.id ? tutorialMission : missions.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown mission ${id}`);
  return m;
}
