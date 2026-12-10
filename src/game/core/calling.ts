import { z } from 'zod';
import { closedWhy, defaultParty, fitGear, heroTemplate, levelOf, raceOf, scaleTemplate, sheetSchema, suggestedParty, validateSheet, type FamilyDef, type GameData, type Sheet, type Spec, type Trait } from './character';
import { readyHero } from './duel';
import type { Content } from './game';
import type { MissionData } from './schemas';
import type { AbilityDef, UnitTemplate } from './types';

/**
 * Callings. A companion who chooses has no race, no class and no specialisation until the player picks them at the
 * start of a game, along with a name to fight under and two traits if wanted. The pick is stored with the save.
 * From it the game builds the companion's unit: the class's opening abilities at a companion's strength, on the
 * chosen race, with the traits picked, under the name picked, with the companion's own title and gift kept.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(30);

export const callingSchema = z.object({
  raceId: slug,
  classId: slug,
  /** The painted figure picked, where the pick was made from a picture. */
  look: slug.optional(),
  /** The gender chosen: a man or a woman. It picks the painting and nothing else. */
  gender: z.enum(['m', 'f']).optional(),
  /** The specialisation chosen at the start. A companion is not ready to march until one is named. */
  specId: slug.optional(),
  /** The name the companion fights under, where it is not their own. Plain text. */
  name: z
    .string()
    .min(1)
    .max(20)
    .regex(/^[\p{L}\p{N} .'-]+$/u)
    .optional(),
  /** Two traits, each a gain with a cost. */
  traits: z.array(slug).length(2).optional(),
});
export type Calling = z.infer<typeof callingSchema>;

/** Callings by companion id. Small on purpose: it travels inside save codes and play by post codes. */
export const callingsSchema = z.record(z.string().max(40), callingSchema).refine((r) => Object.keys(r).length <= 12, 'Too many callings.');
export type Callings = z.infer<typeof callingsSchema>;

/**
 * A companion fights below a commander of the same class. How far below is set per class in config/callings.json,
 * tuned by scripts/callings.ts so that a chosen companion is worth what the ready-made companion in the same role was worth.
 * One number scales both the hit points and the amounts of the class's abilities. A class the table does not name takes this one.
 */
export const COMPANION_STRENGTH = 0.85;

/** The strength to build a companion at. The game reads the table. The balance script tries others. */
export interface Strength {
  hp: number;
  damage: number;
}

/** The stored strength of a companion of a class. */
export function strengthOf(data: GameData, classId: string): Strength {
  const k = data.companionStrength?.[classId] ?? COMPANION_STRENGTH;
  return { hp: k, damage: k };
}

/** What a trait may change on a companion. A trait that works on the whole company or on the enemy is the commander's alone. */
const UNIT_MODS = new Set(['hpPct', 'damagePct', 'physPct', 'spellPct', 'healPct', 'defence', 'initiative', 'move', 'vision']);

/** The traits a companion may pick: none of Mark's own, and none that reach beyond the one who carries it. */
export function companionTraits(data: GameData): Trait[] {
  return data.traits.filter((t) => !t.personal && [t.benefit, t.cost].every((p) => Object.keys(p.mods ?? {}).every((k) => UNIT_MODS.has(k))));
}

/** The specialisations a calling's class offers. */
export function specsOf(data: GameData, classId: string): Spec[] {
  return (data.classes.find((c) => c.id === classId)?.specs ?? []).filter((s) => s.available);
}

/** A level 1 sheet of a race and class, built as the ready heroes are. Undefined when the game has no such race or class, or the calling names a specialisation or a trait it may not. */
export function callingSheet(data: GameData, name: string, c: Pick<Calling, 'raceId' | 'classId' | 'look' | 'gender' | 'specId' | 'traits'>, level = 1, reserved = false): Sheet | undefined {
  // A people held in reserve makes a sheet only for the one of the cast the game holds it for.
  const race = reserved ? raceOf(data, c.raceId) : data.races.find((r) => r.id === c.raceId);
  const cls = data.classes.find((x) => x.id === c.classId);
  if (!race || !cls || !cls.available || closedWhy(race, cls.id)) return undefined;
  if (c.specId && !specsOf(data, c.classId).some((s) => s.id === c.specId)) return undefined;
  const s: Sheet = { ...readyHero(data, c.classId, level, name, c.specId), raceId: c.raceId };
  s.freeLean = s.freeLean.slice(0, race.freeLean);
  fitGear(data, s);
  if (c.look) s.look = c.look;
  if (c.gender) s.gender = c.gender;
  if (c.specId) s.path = c.specId;
  if (c.traits) {
    const open = companionTraits(data);
    if (new Set(c.traits).size !== 2 || !c.traits.every((id) => open.some((t) => t.id === id))) return undefined;
    s.traits = [...c.traits];
  }
  return validateSheet(data, s).length === 0 ? s : undefined;
}

/** True when a calling names a real race and an available class, and nothing it may not. */
export function validCalling(data: GameData, c: Calling): boolean {
  return callingSheet(data, 'x', c) !== undefined;
}

/** True when a calling is ready to march: valid, with a specialisation named where the class offers any. */
export function readyCalling(data: GameData, c: Calling | undefined): boolean {
  return !!c && validCalling(data, c) && (!!c.specId || specsOf(data, c.classId).length === 0);
}

/** "Orc Druid, Guardian": the people, the class and the specialisation of a calling, in words. */
export function callingTitle(data: GameData, c: Pick<Calling, 'raceId' | 'classId' | 'specId'>): string {
  const race = raceOf(data, c.raceId)?.name ?? '';
  const cls = data.classes.find((x) => x.id === c.classId);
  const spec = cls?.specs?.find((s) => s.id === c.specId)?.name;
  return `${race} ${cls?.name ?? ''}`.trim() + (spec ? `, ${spec}` : '');
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/** The gift: the one ability of the ready-made unit that the companion keeps. Its id is set apart from the class's own. */
function giftOf(base: UnitTemplate, def: FamilyDef, kit: readonly AbilityDef[]): AbilityDef | undefined {
  const own = def.gift ? base.abilities.find((a) => a.id === def.gift!.ability) : undefined;
  if (!own || !def.gift) return undefined;
  const basic = kit[0];
  return {
    ...own,
    id: `${base.id}-${own.id}`,
    ...(def.gift.desc ? { desc: def.gift.desc } : {}),
    ...(def.gift.reach === 'basic' && basic ? { range: basic.range } : {}),
  };
}

/**
 * The unit a companion fields under a calling, at level 1. A battle scales it to the commander's level
 * as it scales every companion. Undefined when the calling is not valid: the ready-made unit then stands.
 */
export function chosenTemplate(data: GameData, base: UnitTemplate, def: FamilyDef, calling: Calling, strength: Strength = strengthOf(data, calling.classId)): UnitTemplate | undefined {
  const sheet = callingSheet(data, calling.name ?? base.name, calling);
  if (!sheet) return undefined;
  const hero = scaleTemplate(heroTemplate(data, sheet), 1, strength.hp, strength.damage);
  const gift = giftOf(base, def, hero.abilities);
  const passives = [...new Set([...(hero.passives ?? []), ...(base.passives ?? [])])];
  return {
    id: base.id,
    name: calling.name ?? base.name,
    title: base.title,
    role: hero.role,
    shape: base.shape,
    maxHp: hero.maxHp,
    move: hero.move,
    initiative: hero.initiative,
    defence: round2(hero.defence),
    vision: hero.vision,
    abilities: gift ? [...hero.abilities, gift] : hero.abilities,
    ...(passives.length ? { passives } : {}),
  };
}

/**
 * One of the family as a commander in shared play: the commander the sheet makes, at a commander's full strength,
 * under the character's own title and token shape, with the gift kept. The gift is scaled to the sheet's level as a battle scales a companion's.
 * A character the game does not know leaves the commander as the sheet makes it.
 */
export function castCommander(data: GameData, base: Content, id: string, sheet: Sheet): UnitTemplate {
  const hero = heroTemplate(data, sheet);
  const def = castDef(data, id);
  const unit = base.templates[id];
  if (!def || !unit) return hero;
  const gift = giftOf(scaleTemplate(unit, levelOf(sheet)), def, hero.abilities);
  const passives = [...new Set([...(hero.passives ?? []), ...(unit.passives ?? [])])];
  return {
    ...hero,
    ...(unit.title ? { title: unit.title } : {}),
    shape: unit.shape,
    abilities: gift && !hero.abilities.some((a) => a.id === gift.id) ? [...hero.abilities, gift] : hero.abilities,
    ...(passives.length ? { passives } : {}),
  };
}

/** The calling a cast seat carries: no fighting name, since the seat sits under the character's own. */
export type SeatCalling = Pick<Calling, 'raceId' | 'classId' | 'look' | 'gender' | 'specId' | 'traits'>;

/**
 * A seat one of the family sits in as a commander, in any game played together: who, and the calling picked on the
 * device of the person playing them. The sheet beside it must be the one that calling makes, so a seat cannot claim
 * a calling and field another.
 */
export const castSeatSchema = z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), k: callingSchema.omit({ name: true }).strict() });
export type CastSeat = z.infer<typeof castSeatSchema>;

/** The record of one of the cast who can command in shared play: one of the six who choose, or a ready-made companion with a calling of their own. */
export function castDef(data: GameData, id: string): FamilyDef | undefined {
  return data.family?.find((f) => f.id === id) ?? data.readyCast?.find((f) => f.id === id);
}

/** The one calling a ready-made companion commands under. Nobody chooses it, so a seat must carry exactly this. */
export function fixedCalling(data: GameData, id: string): SeatCalling | undefined {
  const s = data.readyCast?.find((f) => f.id === id)?.starter;
  return s ? { raceId: s.raceId, classId: s.classId, ...(s.look ? { look: s.look } : {}), specId: s.specId } : undefined;
}

/** Why a seat's claim to be one of the family does not stand. Undefined when it does. */
export function castSeatProblem(data: GameData, base: Content, name: string, sheet: Sheet, c: CastSeat, level: number): string | undefined {
  const who = castDef(data, c.id) ? base.templates[c.id] : undefined;
  if (!who || who.name !== name) return 'A seat in that code names someone this game does not know.';
  const fixed = fixedCalling(data, c.id);
  const same = !!fixed && c.k.raceId === fixed.raceId && c.k.classId === fixed.classId && c.k.specId === fixed.specId && c.k.look === fixed.look && !c.k.gender && !c.k.traits;
  const made = fixed ? (same ? callingSheet(data, name, fixed, level, true) : undefined) : readyCalling(data, c.k) ? callingSheet(data, name, c.k, level) : undefined;
  if (!made || JSON.stringify(sheetSchema.parse(made)) !== JSON.stringify(sheetSchema.parse(sheet))) return `${name} in that code is not the commander the calling makes. The code was changed after it was made.`;
  return undefined;
}

/** The ready-made units with every chosen companion rebuilt from its calling. The same content comes back when nothing is chosen. */
export function applyCallings(base: Content, data: GameData, callings: Callings | undefined, strength?: Strength): Content {
  if (!callings || !data.family?.length) return base;
  let templates: Record<string, UnitTemplate> | undefined;
  for (const def of data.family) {
    const calling = callings[def.id];
    const unit = base.templates[def.id];
    if (!calling || !unit) continue;
    const built = chosenTemplate(data, unit, def, calling, strength);
    if (built) (templates ??= { ...base.templates })[def.id] = built;
  }
  return templates ? { ...base, templates } : base;
}

/** The companions who have yet to choose, or have yet to name a specialisation. A battle may not field them. */
export function unchosen(data: GameData, callings: Callings | undefined): string[] {
  return (data.family ?? []).filter((f) => !readyCalling(data, callings?.[f.id])).map((f) => f.id);
}

/** The calling one of the family begins with, where the roster names one. */
export function starterOf(data: GameData, id: string): Calling | undefined {
  const s = data.family?.find((f) => f.id === id)?.starter;
  return s ? { raceId: s.raceId, classId: s.classId, ...(s.look ? { look: s.look } : {}), ...(s.gender ? { gender: s.gender } : {}), specId: s.specId, ...(s.name ? { name: s.name } : {}) } : undefined;
}

/**
 * The name a seat of the family is seen under on the field, where it is not the seat's own: the name its calling
 * carries, or the starter's name while the seat still wears the starter's own painting.
 */
export function seatAlias(data: GameData, id: string, k: Pick<Calling, 'raceId' | 'classId' | 'look' | 'name'> | undefined): string | undefined {
  if (!k) return undefined;
  if (k.name) return k.name;
  const s = starterOf(data, id);
  return s?.name && s.look && k.look === s.look && k.raceId === s.raceId && k.classId === s.classId ? s.name : undefined;
}

/**
 * The seat a saved commander sits in as their own: the seat whose starter carries the commander's name, people and class.
 * Matt's word of 10 December 2026: a saved Matteus takes the seat that starts as Matteus, and keeps his level and gear there.
 */
export function seatOfCommander(data: GameData, sheet: Pick<Sheet, 'name' | 'raceId' | 'classId'>): string | undefined {
  const name = sheet.name.trim().toLowerCase();
  return data.family?.find((f) => !!f.starter?.name && f.starter.name.toLowerCase() === name && f.starter.raceId === sheet.raceId && f.starter.classId === sheet.classId)?.id;
}

/** A seat's starter as a commander to keep: the starter's own name, people, class, path and painting, at level 1. */
export function starterCommander(data: GameData, id: string): Sheet | undefined {
  const s = starterOf(data, id);
  return s?.name ? callingSheet(data, s.name, s) : undefined;
}

/**
 * Every one of the family stands ready. One who has chosen keeps the choice. One who chose a people and a class
 * and no path takes the first path of the class. One with nothing, or with a calling that no longer stands, takes the starter.
 */
export function withStarters(data: GameData, callings: Callings | undefined): Callings | undefined {
  const out: Callings = { ...(callings ?? {}) };
  for (const f of data.family ?? []) {
    const c = out[f.id];
    if (readyCalling(data, c)) continue;
    const first = c && validCalling(data, c) ? specsOf(data, c.classId)[0] : undefined;
    const starter = starterOf(data, f.id);
    if (c && first) out[f.id] = { ...c, specId: first.id };
    else if (starter) out[f.id] = starter;
  }
  return Object.keys(out).length ? out : undefined;
}

/** One set of callings for a game with several seats. Where two seats name the same companion, the earlier seat's word stands. */
export function mergeCallings(seats: readonly (Callings | undefined)[]): Callings | undefined {
  let out: Callings | undefined;
  for (const k of [...seats].reverse()) if (k) out = { ...(out ?? {}), ...k };
  return out;
}

/** Only the callings of the companions named, to keep codes short. */
export function callingsFor(callings: Callings | undefined, ids: readonly string[]): Callings | undefined {
  if (!callings) return undefined;
  const out: Callings = {};
  for (const id of ids) if (callings[id]) out[id] = callings[id]!;
  return Object.keys(out).length ? out : undefined;
}

/**
 * The party offered to a company that chose its own callings. The names the mission or the class suggests were written
 * for the ready-made units, where Jus held the front and Kenny mended. Under callings anyone may be anything, so the
 * suggestion is mended: where the party lacks a healer or a tank and the pool holds one, that one takes the last place
 * whose role the party holds twice. The player may still change every place.
 */
export function soundParty(base: Content, data: GameData, mission: MissionData, sheet: Sheet, pool: readonly string[]): string[] {
  const party = [...suggestedParty(base, data, mission, sheet)];
  if (mission.practice) return party;
  // Someone suggested who is not in the pool has yet to join the company: the mission's own party stands in, then whoever is next.
  const spare = [...new Set([...defaultParty(mission), ...pool])].filter((id) => pool.includes(id) && !party.includes(id) && !!base.templates[id]);
  for (let i = 0; i < party.length; i++) if (!pool.includes(party[i]!) && spare.length) party[i] = spare.shift()!;
  const heroRole = heroTemplate(data, sheet).role;
  const role = (id: string): string => base.templates[id]?.role ?? 'damage';
  for (const need of ['healer', 'tank']) {
    const roles = [heroRole, ...party.map(role)];
    if (roles.includes(need)) continue;
    const spare = pool.find((id) => !party.includes(id) && !!base.templates[id] && role(id) === need);
    if (!spare) continue;
    let at = -1;
    for (let i = party.length - 1; i >= 0 && at < 0; i--) if (roles.filter((r) => r === role(party[i]!)).length > 1) at = i;
    if (at >= 0) party[at] = spare;
  }
  return party;
}
