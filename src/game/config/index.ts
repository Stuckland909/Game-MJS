import { z } from 'zod';
import { chroniclerSchema, type ChroniclerLines } from '../core/chronicler';
import { backgroundSchema, classSchema, companionSchema, gearSchema, lootSchema, raceSchema, traitSchema, type Companion, type GameData } from '../core/character';
import { itemsSchema, missionSchema, unitTemplatesSchema, type MissionData } from '../core/schemas';
import type { Content } from '../core/game';
import backgroundsRaw from './backgrounds.json';
import chroniclerRaw from './chronicler.json';
import classesRaw from './classes.json';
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
  races: z.array(raceSchema).parse(racesRaw),
  classes: z.array(classSchema).parse(classesRaw),
  traits: z.array(traitSchema).parse(traitsRaw),
  backgrounds: z.array(backgroundSchema).parse(backgroundsRaw),
  gear: gearSchema.parse(gearRaw),
  loot: lootSchema.parse(rewardsRaw),
};

for (const r of gameData.loot.items) if (gameData.loot.items.filter((x) => x.id === r.id).length > 1) throw new Error(`Gear ${r.id} is listed twice`);

export const missions: MissionData[] = [m1, m2, m3, m4, m5, m6, m7].map((m) => missionSchema.parse(m)).sort((a, b) => a.order - b.order);

for (const m of missions) for (const id of m.rewards ?? []) if (!gameData.loot.items.some((r) => r.id === id)) throw new Error(`Mission ${m.id} offers unknown gear: ${id}`);

/** The Chronicler's lines, checked on load. */
export const chronicler: ChroniclerLines = chroniclerSchema.parse(chroniclerRaw);

/** The practice battle behind the Tutorial button. It sits outside the campaign. */
export const tutorialMission: MissionData = missionSchema.parse(tutorialRaw);

/** The field for pass and play: two parties, one green. It sits outside the campaign. */
export const duelMission: MissionData = missionSchema.parse(duelRaw);

/** Companions the player may take into battle. Every entry must point at a real unit. */
export const roster: Companion[] = z.array(companionSchema).parse(companionsRaw.roster).filter((c) => !!content.templates[c.templateId]);

export function getMission(id: string): MissionData {
  const m = id === tutorialMission.id ? tutorialMission : missions.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown mission ${id}`);
  return m;
}
