import { z } from 'zod';
import { MAX_PARTY, type Content, type GameOptions, type PartyMember } from './game';
import { abilitySchema, type MissionData } from './schemas';
import type { AbilityDef, Effect, UnitTemplate } from './types';

/* ---------- data schemas ---------- */

export const STAT_KEYS = ['str', 'agi', 'vig', 'int', 'spi', 'pre'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_NAMES: Record<StatKey, string> = { str: 'Strength', agi: 'Agility', vig: 'Vigour', int: 'Intellect', spi: 'Spirit', pre: 'Presence' };
export const STAT_HELP: Record<StatKey, string> = {
  str: 'Physical damage: 6% per point.',
  agi: 'Initiative: acts sooner each turn.',
  vig: 'Hit points: 6% per point.',
  int: 'Spell damage: 6% per point.',
  spi: 'Healing, shields and wards: 6% per point.',
  pre: 'Companion morale, and the strength of summons and minions.',
};

export const STAT_BASE = 4;
export const STAT_MIN = 2;
export const STAT_MAX = 8;
export const STAT_POINTS = 10;
export const LEVEL_CAP = 20;
export const XP_PER_LEVEL = 100;

const modsSchema = z
  .object({
    hpPct: z.number(),
    damagePct: z.number(),
    physPct: z.number(),
    spellPct: z.number(),
    healPct: z.number(),
    defence: z.number(),
    initiative: z.number().int(),
    move: z.number().int(),
    vision: z.number().int(),
    companionHpPct: z.number(),
    enemyMorale: z.number().int(),
    startItem: z.string(),
    /** Shape-change forms: extra turns, cooldown change, HP and damage. */
    formTurns: z.number().int(),
    formCooldown: z.number().int(),
    formHpPct: z.number(),
    formDamagePct: z.number(),
  })
  .partial();
export type Mods = z.infer<typeof modsSchema>;

const statsSchema = z.object({ str: z.number().int(), agi: z.number().int(), vig: z.number().int(), int: z.number().int(), spi: z.number().int(), pre: z.number().int() });
export type Stats = z.infer<typeof statsSchema>;

export const raceSchema = z.object({
  id: z.string(),
  name: z.string(),
  blurb: z.string(),
  lean: statsSchema.partial(),
  freeLean: z.number().int().min(0),
  /** A trait may also grant one ability that every member of the race carries, whatever the class. */
  trait: z.object({ id: z.string(), name: z.string(), desc: z.string(), passive: z.string().optional(), mods: modsSchema.optional(), grants: abilitySchema.optional() }),
  /** Kindred callings: the classes this people takes to, and the small edge a hero of one of them carries. */
  kin: z.object({ name: z.string(), desc: z.string(), classes: z.array(z.string()).min(1), mods: modsSchema }).optional(),
  /** Classes closed to this people, each with the sentence the player reads. Empty or absent: every class is open. */
  closed: z.array(z.object({ classId: z.string(), why: z.string().min(4).max(160) })).optional(),
  beast: z.string(),
  /** The unit a Naturalist of this race may keep from the start, once it is built. */
  beastId: z.string().optional(),
  forms: z.array(z.string()).length(3),
  /** Unit templates for the forms that are built, in the same order as forms. */
  formIds: z.array(z.string()).max(3).optional(),
  /** A people the rules hold that no player can pick yet. One of the cast may belong to it. */
  reserved: z.boolean().optional(),
});
export type Race = z.infer<typeof raceSchema>;

/** The people's kindred edge, when the class is one of its kindred callings. */
export function kinOf(race: Race | undefined, classId: string | undefined): Race['kin'] {
  return race?.kin && classId && race.kin.classes.includes(classId) ? race.kin : undefined;
}

/** Why a class is closed to a people, in the words the player reads. Undefined when the class is open. */
export function closedWhy(race: Race | undefined, classId: string | undefined): string | undefined {
  return classId ? race?.closed?.find((c) => c.classId === classId)?.why : undefined;
}

/**
 * The class a people take up when the one asked for is closed to them: their first kindred calling that is open,
 * then the first open class. The class asked for comes back unchanged when it is open.
 */
export function openClassFor(race: Race | undefined, classes: readonly { id: string; available: boolean }[], classId: string): string | undefined {
  const open = (id: string): boolean => classes.some((c) => c.id === id && c.available) && !closedWhy(race, id);
  if (open(classId)) return classId;
  return race?.kin?.classes.find(open) ?? classes.find((c) => open(c.id))?.id;
}

const perkSchema = z.object({ text: z.string(), mods: modsSchema.optional(), passive: z.string().optional() });
export const traitSchema = z.object({ id: z.string(), name: z.string(), personal: z.boolean().optional(), benefit: perkSchema, cost: perkSchema });
export type Trait = z.infer<typeof traitSchema>;

export const backgroundSchema = z.object({ id: z.string(), name: z.string(), perk: z.string(), mods: modsSchema });
export type Background = z.infer<typeof backgroundSchema>;

export const gearSchema = z.object({
  armour: z.array(z.object({ id: z.string(), name: z.string(), defence: z.number(), initiative: z.number().int() })),
  weapons: z.array(z.object({ id: z.string(), name: z.string(), hands: z.union([z.literal(1), z.literal(2)]), mods: modsSchema })),
  offhands: z.array(z.object({ id: z.string(), name: z.string(), mods: modsSchema })),
  banner: z.object({ colours: z.array(z.object({ id: z.string(), name: z.string(), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })), crests: z.array(z.string()) }),
});
export type Gear = z.infer<typeof gearSchema>;

const talentOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  desc: z.string(),
  mods: modsSchema.optional(),
  passive: z.string().optional(),
  replaces: z.array(abilitySchema).optional(),
  grants: z.array(abilitySchema).optional(),
  /** Branch of a branching tree, such as an element. */
  branch: z.string().optional(),
  /** Talent that must already be chosen at an earlier level. */
  requires: z.string().optional(),
});
export type TalentOption = z.infer<typeof talentOptionSchema>;
const talentTierSchema = z.object({ level: z.number().int(), options: z.array(talentOptionSchema).min(2) });
export type TalentTier = z.infer<typeof talentTierSchema>;
const levelledAbility = z.object({ level: z.number().int().min(1).max(20), ability: abilitySchema });
const hpTier = z.enum(['lowest', 'low', 'medium', 'high', 'highest']);
const limits = { armour: z.array(z.string()).min(1), weapons: z.array(z.string()).min(1), offhands: z.array(z.string()).min(1) };

export const specSchema = z.object({
  id: z.string(),
  name: z.string(),
  available: z.boolean(),
  blurb: z.string(),
  role: z.enum(['tank', 'healer', 'damage']).optional(),
  hpTier: hpTier.optional(),
  /** Armour allowed from a given level, for rules such as "plate from level 15". */
  armour: z.array(z.string()).optional(),
  armourFromLevel: z.record(z.string(), z.number().int()).optional(),
  weapons: z.array(z.string()).optional(),
  offhands: z.array(z.string()).optional(),
  /** When set, two one-handed weapons may be carried. */
  dualWield: z.boolean().optional(),
  minion: z.string().optional(),
  /** Other companions the specialisation may keep in place of its first, each from a level. */
  bonds: z.array(z.object({ id: z.string(), level: z.number().int().min(1).max(20) })).optional(),
  /** The specialisation may keep its race's beast and any wild beast it has tamed. */
  tames: z.boolean().optional(),
  passives: z.array(z.string()).optional(),
  mods: modsSchema.optional(),
  /** Extra mods that apply only while no armour is worn. */
  noArmourMods: modsSchema.optional(),
  /** Class abilities this specialisation gives up. */
  removes: z.array(z.string()).optional(),
  abilities: z.array(levelledAbility).optional(),
  talents: z.array(talentTierSchema).optional(),
  /** Most branches the talents may span, for branching trees. */
  maxBranches: z.number().int().min(1).optional(),
  /** True when the specialisation changes shape into the race's forms. */
  forms: z.boolean().optional(),
});
export type Spec = z.infer<typeof specSchema>;

export const classSchema = z.object({
  id: z.string(),
  name: z.string(),
  available: z.boolean(),
  blurb: z.string(),
  role: z.enum(['tank', 'healer', 'damage']).optional(),
  shape: z.enum(['circle', 'square', 'triangle', 'diamond', 'hexagon', 'star']).optional(),
  hpTier: hpTier.optional(),
  move: z.number().int().optional(),
  initiative: z.number().int().optional(),
  vision: z.number().int().optional(),
  /** Extra percent per level above the first, on top of the shared level curve. Keeps the classes level with each other late in the campaign. */
  growth: z.object({ hpPct: z.number().min(-5).max(10), damagePct: z.number().min(-5).max(10), healPct: z.number().min(-5).max(10) }).partial().optional(),
  /** Companions this class marches with when the player has not chosen. A class that holds the line or heals brings more damage. */
  party: z.array(z.string()).optional(),
  armour: limits.armour.optional(),
  weapons: limits.weapons.optional(),
  offhands: limits.offhands.optional(),
  abilities: z.array(levelledAbility).optional(),
  talents: z.array(talentTierSchema).optional(),
  specs: z.array(specSchema).optional(),
});
export type ClassDef = z.infer<typeof classSchema>;
export type Role = NonNullable<ClassDef['role']>;

/** The three kit slots a piece of gear can fill. A mount is a gear slot like the others. */
export const KIT_SLOTS = ['mount', 'charm', 'relic'] as const;
export type KitSlot = (typeof KIT_SLOTS)[number];
export const KIT_NAMES: Record<KitSlot, string> = { mount: 'Mount', charm: 'Charm', relic: 'Relic' };

/** A piece of gear won in battle. It sits in one kit slot and changes the hero through mods. */
export const rewardSchema = z.object({
  id: z.string().max(40),
  name: z.string(),
  kind: z.enum(KIT_SLOTS),
  desc: z.string(),
  mods: modsSchema.optional(),
  /** Saddlebag slots. Each one carries a healing potion into battle. */
  carry: z.number().int().min(1).max(3).optional(),
  /** A rare combat mount. It never drops. It is earned by a feat and fights beside its rider. */
  rare: z.boolean().optional(),
  /** The level a rider needs. Below it the mount gives nothing. */
  minLevel: z.number().int().min(1).max(20).optional(),
  /** What the mount does in battle: its rider gains these abilities. */
  abilities: z.array(abilitySchema).max(2).optional(),
  /** How the mount is earned, in the game's own words. */
  feat: z.string().optional(),
  /** A mount bred by one of the peoples. It never drops: the commander is given it on reaching this level. */
  level: z.number().int().min(2).max(20).optional(),
  /** The people that breeds it, by id. It says where the mount comes from and limits no one. */
  bredBy: z.string().max(30).optional(),
  /** Warband spoils: a piece only a battle fought together gives. No solo table may name it. */
  coop: z.boolean().optional(),
});
export type Reward = z.infer<typeof rewardSchema>;

/** A tier of gear. A higher tier carries a higher rating and multiplies the item's percentages. */
export const tierSchema = z.object({
  id: z.string().max(20),
  name: z.string(),
  rating: z.number().int().positive(),
  scale: z.number().min(1).max(5),
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
});
export type Tier = z.infer<typeof tierSchema>;

/** The brief asks for three tiers of gear. */
export const TIER_COUNT = 3;
const odds = z.array(z.number().min(0)).length(TIER_COUNT);
const byDifficulty = <T extends z.ZodType>(v: T) => z.object({ easy: v, normal: v, hard: v });
/** Gear, its tiers and how often it drops. */
export const lootSchema = z.object({
  tiers: z.array(tierSchema).length(TIER_COUNT),
  drops: z.object({
    /** Chance that a defeated enemy drops gear. A boss always drops. */
    chance: byDifficulty(z.number().min(0).max(1)),
    /** Rolls taken for the tier, best one kept. Harder battles roll more often. */
    rolls: byDifficulty(z.number().int().min(1).max(4)),
    /** Weights for each tier, lowest first. */
    enemy: odds,
    boss: odds,
    victory: odds,
  }),
  items: z.array(rewardSchema),
});
export type Loot = z.infer<typeof lootSchema>;

/** The consumable a saddlebag slot carries. */
export const CARRIED_ITEM = 'potion';

/** Mods that are percentages. A higher tier multiplies these when they help. Whole numbers stay as written. */
const SCALED: (keyof Mods)[] = ['hpPct', 'damagePct', 'physPct', 'spellPct', 'healPct', 'defence', 'companionHpPct', 'formHpPct', 'formDamagePct'];

/** A piece of gear's mods at a tier. */
export function tierMods(loot: Loot, reward: Reward, tier: number): Mods {
  const scale = loot.tiers[Math.max(0, Math.min(loot.tiers.length - 1, tier))]?.scale ?? 1;
  const out: Mods = { ...(reward.mods ?? {}) };
  for (const k of SCALED) {
    const v = out[k];
    if (typeof v !== 'number' || v <= 0) continue;
    (out as Record<string, number>)[k] = k === 'defence' ? Math.round(v * scale * 1000) / 1000 : Math.round(v * scale * 10) / 10;
  }
  return out;
}

/** A wild beast a Naturalist may tame: the unit and the level it asks. */
export interface WildDef {
  id: string;
  level: number;
  dragon?: boolean | undefined;
}

export interface GameData {
  /** The wild beasts of the world. Absent in tests that need none. */
  wild?: WildDef[];
  races: Race[];
  classes: ClassDef[];
  traits: Trait[];
  backgrounds: Background[];
  gear: Gear;
  loot: Loot;
  /** Peoples the rules hold that no player can pick yet. A picker never lists them. */
  reservedRaces?: readonly Race[];
  /** The companions who choose their own race and class at the start of a game. Absent in tests that need none. */
  family?: readonly FamilyDef[];
  /** Ready-made companions who can also command in shared play, each under the one calling the game holds for them. Nobody chooses for them. */
  readyCast?: readonly FamilyDef[];
  /** How strong a companion of each class is when a player picks that class for one of the family: 1 is a commander's own strength. */
  companionStrength?: Readonly<Record<string, number>>;
}

/**
 * A companion who chooses. The unit keeps its name, its trait and one ability of its own, the gift,
 * whatever calling it takes.
 */
export interface FamilyDef {
  /** The companion's unit template. */
  id: string;
  /** The ability of the ready-made unit that the companion keeps under any calling. */
  gift?: { ability: string; desc?: string | undefined; reach?: 'basic' | undefined } | undefined;
  /** The calling the companion begins with, until the player changes it. */
  starter?: { raceId: string; classId: string; look?: string | undefined; specId: string; gender?: 'f' | 'm' | undefined; name?: string | undefined } | undefined;
}

/* ---------- the character sheet ---------- */

export const sheetSchema = z.object({
  v: z.literal(1),
  name: z.string().min(1).max(20),
  raceId: z.string().max(30),
  /** Humans place their two lean points freely. */
  freeLean: z.array(z.enum(STAT_KEYS)).max(2),
  classId: z.string().max(30),
  specId: z.string().max(30).optional(),
  /** The specialisation declared at the start of the game. The commander takes it up on reaching level 10. */
  path: z.string().max(30).optional(),
  stats: statsSchema,
  traits: z.array(z.string().max(40)).length(2),
  backgroundId: z.string().max(30),
  armour: z.string().max(30),
  weapon: z.string().max(30),
  offhand: z.string().max(30),
  banner: z.object({ colour: z.string().max(20), crest: z.string().max(20) }),
  xp: z.number().int().min(0).max(LEVEL_CAP * XP_PER_LEVEL),
  /** Talent choices keyed by level. */
  talents: z.record(z.string().max(4), z.string().max(40)),
  /** Rewards in use: one mount, one charm and one relic at most. */
  /** The companion kept at the commander's side, where the specialisation offers a choice. */
  bond: z.string().max(40).optional(),
  /** The painted figure the player chose to look like. It shows only while it paints the sheet's race and class. */
  look: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(30).optional(),
  /** The gender chosen: a man or a woman. It picks the painting and changes no number, no ability and no line of story. */
  gender: z.enum(['m', 'f']).optional(),
  kit: z.partialRecord(z.enum(KIT_SLOTS), z.object({ id: z.string().max(40), tier: z.number().int().min(0).max(2) })).optional(),
});
export type Sheet = z.infer<typeof sheetSchema>;

export const HP_TIERS: Record<z.infer<typeof hpTier>, number> = { lowest: 24, low: 30, medium: 38, high: 46, highest: 56 };

export function levelOf(sheet: Pick<Sheet, 'xp'>): number {
  return Math.min(LEVEL_CAP, 1 + Math.floor(sheet.xp / XP_PER_LEVEL));
}

export const hpScale = (level: number): number => 1 + 0.06 * (level - 1);
export const damageScale = (level: number): number => 1 + 0.05 * (level - 1);

export function pointsSpent(stats: Stats): number {
  return STAT_KEYS.reduce((sum, k) => sum + (stats[k] - STAT_BASE), 0);
}

/** Starting spreads the creator offers. Each spends every point, and the player may move any of them. */
const SPREADS = {
  caster: { str: 2, agi: 6, vig: 6, int: 8, spi: 6, pre: 6 },
  devout: { str: 2, agi: 6, vig: 6, int: 6, spi: 8, pre: 6 },
  bulwark: { str: 8, agi: 5, vig: 8, int: 2, spi: 5, pre: 6 },
  skirmisher: { str: 8, agi: 8, vig: 6, int: 2, spi: 4, pre: 6 },
  oathsworn: { str: 7, agi: 4, vig: 7, int: 5, spi: 6, pre: 5 },
  ascetic: { str: 8, agi: 7, vig: 6, int: 2, spi: 6, pre: 5 },
} satisfies Record<string, Stats>;
const CLASS_SPREAD: Record<string, keyof typeof SPREADS> = {
  warrior: 'bulwark', titan: 'bulwark', warden: 'bulwark',
  ranger: 'skirmisher', rogue: 'skirmisher',
  priest: 'devout', cleric: 'devout', druid: 'devout',
  paladin: 'oathsworn', monk: 'ascetic',
};

/** A spread that suits the class: strength for those who fight by hand, spirit for healers, intellect for the rest. */
export function suggestedStats(classId: string): Stats {
  return { ...SPREADS[CLASS_SPREAD[classId] ?? 'caster'] };
}

/** Final stats: point-buy plus the race lean. */
export function finalStats(sheet: Sheet, race: Race): Stats {
  const out = { ...sheet.stats };
  for (const k of STAT_KEYS) out[k] += race.lean[k] ?? 0;
  for (const k of sheet.freeLean.slice(0, race.freeLean)) out[k] += 1;
  return out;
}

function find<T extends { id: string }>(list: T[], id: string, what: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new Error(`Unknown ${what}: ${id}`);
  return x;
}

export function classOf(data: GameData, sheet: Sheet): ClassDef {
  return find(data.classes, sheet.classId, 'class');
}

export const DRAGON_TALENT = 'dragon-speaker';
/** The level at which a specialisation is chosen, and so the level a race's beast is first kept. */
const SPEC_LEVEL = 10;

export interface BondChoice {
  id: string;
  /** The level the commander needs to keep it. */
  level: number;
  /** Where it comes from: the specialisation's first companion, a later one, the race's beast or the wild. */
  kind: 'first' | 'spec' | 'race' | 'wild';
  dragon?: boolean;
}

/** Every companion the commander's specialisation could keep, whatever the level. A tamer's list includes the wild. */
export function bondChoices(data: GameData, sheet: Sheet): BondChoice[] {
  const spec = specOf(data, sheet);
  if (!spec?.minion) return [];
  const out: BondChoice[] = [{ id: spec.minion, level: 1, kind: 'first' }];
  const add = (c: BondChoice): void => {
    if (!out.some((x) => x.id === c.id)) out.push(c);
  };
  for (const b of spec.bonds ?? []) add({ id: b.id, level: b.level, kind: 'spec' });
  if (spec.tames) {
    const beast = raceOf(data, sheet.raceId)?.beastId;
    if (beast) add({ id: beast, level: SPEC_LEVEL, kind: 'race' });
    for (const w of data.wild ?? []) add({ id: w.id, level: w.level, kind: 'wild', ...(w.dragon ? { dragon: true } : {}) });
  }
  return out;
}

/** May this commander keep that companion now? Level decides, and a dragon wants the talent as well. Ownership of a tamed beast is checked on the profile. */
export function canBond(data: GameData, sheet: Sheet, id: string): boolean {
  const c = bondChoices(data, sheet).find((x) => x.id === id);
  return !!c && levelOf(sheet) >= c.level && (!c.dragon || Object.values(sheet.talents).includes(DRAGON_TALENT));
}

/** The companion at the commander's side: the chosen one where the choice stands, else the specialisation's first. */
export function bondOf(data: GameData, sheet: Sheet): string | undefined {
  const spec = specOf(data, sheet);
  if (!spec?.minion) return undefined;
  return sheet.bond && canBond(data, sheet, sheet.bond) ? sheet.bond : spec.minion;
}

export function specOf(data: GameData, sheet: Sheet): Spec | undefined {
  return sheet.specId ? classOf(data, sheet).specs?.find((s) => s.id === sheet.specId) : undefined;
}

/** Armour, weapons and off-hands this sheet may use at its level. Spec limits replace class limits. */
export function allowedGear(data: GameData, sheet: Sheet): { armour: string[]; weapons: string[]; offhands: string[]; dualWield: boolean } {
  const cls = classOf(data, sheet);
  const spec = specOf(data, sheet);
  const level = levelOf(sheet);
  let armour = spec?.armour ?? cls.armour ?? [];
  const gates = spec?.armourFromLevel ?? {};
  armour = armour.filter((a) => (gates[a] ?? 1) <= level);
  return { armour, weapons: spec?.weapons ?? cls.weapons ?? [], offhands: spec?.offhands ?? cls.offhands ?? ['none'], dualWield: spec?.dualWield ?? false };
}

/** A people by id: one a player can pick, or one the rules hold in reserve. */
export function raceOf(data: GameData, id: string | undefined): Race | undefined {
  return data.races.find((r) => r.id === id) ?? data.reservedRaces?.find((r) => r.id === id);
}

/** Every reason a sheet breaks the rules. An empty list means it is legal. */
export function validateSheet(data: GameData, sheet: Sheet): string[] {
  const errors: string[] = [];
  const race = raceOf(data, sheet.raceId);
  const cls = data.classes.find((c) => c.id === sheet.classId);
  if (!race) errors.push('Unknown race.');
  if (!cls) errors.push('Unknown class.');
  if (!race || !cls) return errors;
  if (!cls.available) errors.push(`${cls.name} is not available yet.`);
  const shut = closedWhy(race, cls.id);
  if (shut) errors.push(`No ${race.name} is a ${cls.name}. ${shut}`);
  if (sheet.specId) {
    const spec = cls.specs?.find((s) => s.id === sheet.specId);
    if (!spec) errors.push('Unknown specialisation.');
    else if (!spec.available) errors.push(`${spec.name} is not available yet.`);
    else if (levelOf(sheet) < 10) errors.push('A specialisation needs level 10.');
  }
  if (sheet.path && !cls.specs?.some((s) => s.id === sheet.path && s.available)) errors.push('Unknown path.');
  for (const k of STAT_KEYS) {
    if (sheet.stats[k] < STAT_MIN || sheet.stats[k] > STAT_MAX) errors.push(`${STAT_NAMES[k]} must be between ${STAT_MIN} and ${STAT_MAX}.`);
  }
  if (pointsSpent(sheet.stats) > STAT_POINTS) errors.push('Too many stat points spent.');
  if (sheet.freeLean.length > race.freeLean) errors.push(`${race.name} has no free stat points.`);
  if (new Set(sheet.traits).size !== 2) errors.push('Pick two different traits.');
  for (const t of sheet.traits) if (!data.traits.some((x) => x.id === t)) errors.push(`Unknown trait: ${t}.`);
  if (!data.backgrounds.some((b) => b.id === sheet.backgroundId)) errors.push('Unknown background.');
  if (!data.gear.banner.colours.some((c) => c.id === sheet.banner.colour)) errors.push('Unknown banner colour.');
  if (!data.gear.banner.crests.includes(sheet.banner.crest)) errors.push('Unknown crest.');

  if (sheet.bond && !canBond(data, sheet, sheet.bond)) errors.push(`${sheet.bond} cannot be kept as a companion.`);
  for (const slot of KIT_SLOTS) {
    const worn = sheet.kit?.[slot];
    if (worn && data.loot.items.find((r) => r.id === worn.id)?.kind !== slot) errors.push(`Unknown ${KIT_NAMES[slot].toLowerCase()}: ${worn.id}.`);
  }

  const allowed = allowedGear(data, sheet);
  const weapon = data.gear.weapons.find((w) => w.id === sheet.weapon);
  if (!allowed.armour.includes(sheet.armour)) errors.push(`${cls.name} cannot wear ${sheet.armour}.`);
  if (!weapon || !allowed.weapons.includes(sheet.weapon)) errors.push(`${cls.name} cannot wield ${sheet.weapon}.`);
  const offIsWeapon = data.gear.weapons.find((w) => w.id === sheet.offhand);
  if (offIsWeapon) {
    if (!allowed.dualWield) errors.push(`${cls.name} cannot carry two weapons.`);
    else if (offIsWeapon.hands !== 1 || !allowed.weapons.includes(sheet.offhand)) errors.push(`${sheet.offhand} cannot go in the off hand.`);
  } else if (!allowed.offhands.includes(sheet.offhand)) errors.push(`${cls.name} cannot carry ${sheet.offhand} in the off hand.`);
  if (weapon?.hands === 2 && sheet.offhand !== 'none') errors.push('A two-handed weapon leaves no hand free.');

  const level = levelOf(sheet);
  const tiers = talentTiers(data, sheet);
  for (const lvl of Object.keys(sheet.talents)) {
    const tier = tiers.find((t) => String(t.level) === lvl);
    if (!tier) errors.push(`No talent at level ${lvl}.`);
    else if (tier.level > level) errors.push(`Talent at level ${lvl} is not unlocked.`);
  }
  // Walk the tiers in level order so each choice is judged against the ones before it.
  const earlier: Record<string, string> = {};
  for (const tier of tiers) {
    const choice = sheet.talents[String(tier.level)];
    if (!choice || tier.level > level) continue;
    if (!tier.options.some((o) => o.id === choice)) errors.push(`Unknown talent choice at level ${tier.level}.`);
    else if (!openOptions(data, { ...sheet, talents: earlier }, tier).some((o) => o.id === choice)) errors.push(`The talent at level ${tier.level} is not open to this build.`);
    earlier[String(tier.level)] = choice;
  }
  return errors;
}

/** The roles a class offers through its paths, without repeats: its own role first, then each path's in the order the paths are listed. */
export function classRoles(cls: Pick<ClassDef, 'role' | 'specs'>): Role[] {
  const base = cls.role ?? 'damage';
  const out: Role[] = [base];
  for (const s of cls.specs ?? []) {
    const r = s.role ?? base;
    if (!out.includes(r)) out.push(r);
  }
  return out;
}

/** Every talent tier of the class and the chosen specialisation, lowest level first. */
export function talentTiers(data: GameData, sheet: Sheet): TalentTier[] {
  return [...(classOf(data, sheet).talents ?? []), ...(specOf(data, sheet)?.talents ?? [])].sort((a, b) => a.level - b.level);
}

/** The talents this build may still take at a tier: not taken already, prerequisite met, branch limit kept. */
export function openOptions(data: GameData, sheet: Sheet, tier: TalentTier): TalentOption[] {
  const tiers = talentTiers(data, sheet);
  const spec = specOf(data, sheet);
  const chosen = tiers.flatMap((t) => {
    const o = t.level === tier.level ? undefined : t.options.find((x) => x.id === sheet.talents[String(t.level)]);
    return o ? [o] : [];
  });
  const ids = new Set(chosen.map((o) => o.id));
  const branches = new Set(chosen.flatMap((o) => (o.branch ? [o.branch] : [])));
  return tier.options.filter((o) => {
    if (ids.has(o.id)) return false;
    if (o.requires && !ids.has(o.requires)) return false;
    if (o.branch && spec?.maxBranches && !branches.has(o.branch) && branches.size >= spec.maxBranches) return false;
    return true;
  });
}

/** Talent tiers the sheet has reached but not yet chosen, each with the options open to it. */
export function pendingTalents(data: GameData, sheet: Sheet): { level: number; options: TalentOption[] }[] {
  const level = levelOf(sheet);
  return talentTiers(data, sheet)
    .filter((t) => t.level <= level && !sheet.talents[String(t.level)])
    .map((t) => ({ level: t.level, options: openOptions(data, sheet, t) }));
}

/** Levels at which a shape-changer gains its first, second and third form. */
export const FORM_LEVELS = [10, 14, 20] as const;

/** The specialisation declared at the start, while the class still offers it. */
export function declaredSpec(data: GameData, sheet: Pick<Sheet, 'classId' | 'path'>): Spec | undefined {
  return sheet.path ? data.classes.find((c) => c.id === sheet.classId)?.specs?.find((s) => s.id === sheet.path && s.available) : undefined;
}

/** A commander who declared a path at the start takes it up on reaching level 10. Any other sheet comes back as it was. */
export function followPath(data: GameData, sheet: Sheet): Sheet {
  const spec = declaredSpec(data, sheet);
  return spec && !sheet.specId && levelOf(sheet) >= 10 ? takeSpec(data, sheet, spec.id) : sheet;
}

/** True when the hero has reached level 10 and still has to pick a specialisation that exists. */
export function needsSpec(data: GameData, sheet: Sheet): boolean {
  return levelOf(sheet) >= 10 && !sheet.specId && (classOf(data, sheet).specs ?? []).some((s) => s.available);
}

function addMods(total: Required<Omit<Mods, 'startItem'>> & { startItems: string[] }, m?: Mods): void {
  if (!m) return;
  total.hpPct += m.hpPct ?? 0;
  total.damagePct += m.damagePct ?? 0;
  total.physPct += m.physPct ?? 0;
  total.spellPct += m.spellPct ?? 0;
  total.healPct += m.healPct ?? 0;
  total.defence += m.defence ?? 0;
  total.initiative += m.initiative ?? 0;
  total.move += m.move ?? 0;
  total.vision += m.vision ?? 0;
  total.companionHpPct += m.companionHpPct ?? 0;
  total.enemyMorale += m.enemyMorale ?? 0;
  total.formTurns += m.formTurns ?? 0;
  total.formCooldown += m.formCooldown ?? 0;
  total.formHpPct += m.formHpPct ?? 0;
  total.formDamagePct += m.formDamagePct ?? 0;
  if (m.startItem) total.startItems.push(m.startItem);
}

export interface Derived {
  level: number;
  stats: Stats;
  maxHp: number;
  move: number;
  initiative: number;
  vision: number;
  defence: number;
  physMult: number;
  spellMult: number;
  healMult: number;
  summonMult: number;
  companionHpMult: number;
  companionMorale: number;
  enemyMorale: number;
  formHpMult: number;
  formDamageMult: number;
  startItems: string[];
  passives: string[];
  abilities: AbilityDef[];
}

function scaleEffect(e: Effect, dmg: number, spellOrPhys: (dtype: string) => number, heal: number): Effect {
  switch (e.kind) {
    case 'damage':
    case 'dot':
      return { ...e, amount: Math.max(1, Math.round(e.amount * dmg * spellOrPhys(e.dtype))) };
    case 'heal':
    case 'shield':
    case 'ward':
      return { ...e, amount: Math.max(1, Math.round(e.amount * dmg * heal)) };
    default:
      return e;
  }
}

/** Scale an ability's numbers by level and stat multipliers. Text and shape are untouched. */
export function scaleAbility(ab: AbilityDef, level: number, physMult = 1, spellMult = 1, healMult = 1): AbilityDef {
  const dmg = damageScale(level);
  // A tamer's reach is the tamer's level.
  return { ...ab, effects: ab.effects.map((e) => (e.kind === 'tame' ? { ...e, level } : scaleEffect(e, dmg, (dtype) => (dtype === 'physical' ? physMult : spellMult), healMult))) };
}

/** Scale a ready-made unit (an enemy or a companion) to a level. */
export function scaleTemplate(t: UnitTemplate, level: number, hpMult = 1, damageMult = 1): UnitTemplate {
  return { ...t, maxHp: Math.max(1, Math.round(t.maxHp * hpScale(level) * hpMult)), abilities: t.abilities.map((a) => scaleAbility(a, level, damageMult, damageMult)) };
}

/** Everything the sheet works out to: the numbers the creator shows and the battle uses. */
export function derive(data: GameData, sheet: Sheet): Derived {
  const race = find([...data.races, ...(data.reservedRaces ?? [])], sheet.raceId, 'race');
  const cls = classOf(data, sheet);
  const spec = specOf(data, sheet);
  const level = levelOf(sheet);
  const stats = finalStats(sheet, race);
  const total = { hpPct: 0, damagePct: 0, physPct: 0, spellPct: 0, healPct: 0, defence: 0, initiative: 0, move: 0, vision: 0, companionHpPct: 0, enemyMorale: 0, formTurns: 0, formCooldown: 0, formHpPct: 0, formDamagePct: 0, startItems: [] as string[] };
  const passives: string[] = [...(spec?.passives ?? [])];

  addMods(total, race.trait.mods);
  addMods(total, kinOf(race, cls.id)?.mods);
  if (race.trait.passive) passives.push(race.trait.passive);
  for (const id of sheet.traits) {
    const t = data.traits.find((x) => x.id === id);
    if (!t) continue;
    for (const perk of [t.benefit, t.cost]) {
      addMods(total, perk.mods);
      if (perk.passive) passives.push(perk.passive);
    }
  }
  addMods(total, data.backgrounds.find((b) => b.id === sheet.backgroundId)?.mods);
  addMods(total, spec?.mods);
  if (sheet.armour === 'none') addMods(total, spec?.noArmourMods);
  const armour = data.gear.armour.find((a) => a.id === sheet.armour);
  total.defence += armour?.defence ?? 0;
  total.initiative += armour?.initiative ?? 0;
  addMods(total, data.gear.weapons.find((w) => w.id === sheet.weapon)?.mods);
  addMods(total, (data.gear.offhands.find((o) => o.id === sheet.offhand) ?? data.gear.weapons.find((w) => w.id === sheet.offhand))?.mods);
  // A combat mount's own attacks and guards. They scale with the rider's better arm, so the mount serves any class.
  const ridden: AbilityDef[] = [];
  for (const slot of KIT_SLOTS) {
    const worn = sheet.kit?.[slot];
    const reward = worn ? data.loot.items.find((r) => r.id === worn.id && r.kind === slot) : undefined;
    if (!worn || !reward || level < (reward.minLevel ?? 1)) continue;
    addMods(total, tierMods(data.loot, reward, worn.tier));
    for (let i = 0; i < (reward.carry ?? 0); i++) total.startItems.push(CARRIED_ITEM);
    ridden.push(...(reward.abilities ?? []));
  }

  // Abilities: class and specialisation abilities unlocked by level, then talents patch or add.
  const dropped = new Set(spec?.removes ?? []);
  let abilities: AbilityDef[] = [...(cls.abilities ?? []).filter((a) => !dropped.has(a.ability.id)), ...(spec?.abilities ?? [])].filter((a) => a.level <= level).map((a) => a.ability);
  const tiers = [...(cls.talents ?? []), ...(spec?.talents ?? [])];
  for (const tier of tiers) {
    const choice = tier.options.find((o) => o.id === sheet.talents[String(tier.level)]);
    if (!choice || tier.level > level) continue;
    addMods(total, choice.mods);
    if (choice.passive) passives.push(choice.passive);
    for (const r of choice.replaces ?? []) abilities = abilities.map((a) => (a.id === r.id ? r : a));
    abilities = [...abilities, ...(choice.grants ?? [])];
  }

  // What the race itself grants: one skill a battle, whatever the class.
  if (race.trait.grants) abilities = [...abilities, race.trait.grants];

  // Shape-changers gain one form of their race at each form level. Only forms that are built appear.
  const shifts: AbilityDef[] = [];
  if (spec?.forms) {
    FORM_LEVELS.forEach((formLevel, i) => {
      const templateId = race.formIds?.[i];
      const name = race.forms[i];
      if (!templateId || !name || level < formLevel) return;
      shifts.push({
        id: `shift-${i}`,
        name: `Shape of the ${name}`,
        desc: `Become ${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name} with its own body and attacks. Your HP share carries over.`,
        target: 'self',
        range: 0,
        cooldown: Math.max(1, 5 + total.formCooldown),
        spell: true,
        effects: [{ kind: 'transform', templateId, turns: Math.max(1, 3 + total.formTurns) }],
      });
    });
  }

  const grown = level - 1;
  total.hpPct += (cls.growth?.hpPct ?? 0) * grown;
  total.damagePct += (cls.growth?.damagePct ?? 0) * grown;
  total.healPct += (cls.growth?.healPct ?? 0) * grown;
  const per = (k: StatKey): number => 1 + 0.06 * (stats[k] - STAT_BASE);
  const physMult = per('str') * (1 + (total.damagePct + total.physPct) / 100);
  const spellMult = per('int') * (1 + (total.damagePct + total.spellPct) / 100);
  const healMult = per('spi') * (1 + total.healPct / 100);
  const tier = spec?.hpTier ?? cls.hpTier ?? 'medium';
  const maxHp = Math.max(1, Math.round(HP_TIERS[tier] * hpScale(level) * per('vig') * (1 + total.hpPct / 100)));

  return {
    level,
    stats,
    maxHp,
    move: Math.max(1, (cls.move ?? 3) + total.move),
    initiative: (cls.initiative ?? 5) + Math.round((stats.agi - STAT_BASE) * 0.75) + total.initiative,
    vision: Math.max(1, (cls.vision ?? 3) + total.vision),
    defence: Math.max(0, Math.min(0.5, total.defence)),
    physMult,
    spellMult,
    healMult,
    summonMult: 1 + 0.06 * (stats.pre - STAT_BASE),
    companionHpMult: 1 + total.companionHpPct / 100,
    companionMorale: stats.pre - STAT_BASE,
    enemyMorale: total.enemyMorale,
    formHpMult: 1 + total.formHpPct / 100,
    formDamageMult: 1 + total.formDamagePct / 100,
    startItems: total.startItems,
    passives: [...new Set(passives)],
    abilities: [...abilities.map((a) => scaleAbility(a, level, physMult, spellMult, healMult)), ...shifts, ...ridden.map((a) => scaleAbility(a, level, Math.max(physMult, spellMult), Math.max(physMult, spellMult), 1))],
  };
}

export const HERO_TEMPLATE_ID = 'hero';
/** Unit templates for shape-change forms carry this prefix. */
export const FORM_PREFIX = 'form-';

/** Put gear back inside the limits after a change of class, specialisation, level or weapon. */
export function fitGear(data: GameData, s: Sheet): void {
  const allowed = allowedGear(data, s);
  if (!allowed.armour.includes(s.armour)) s.armour = allowed.armour[allowed.armour.length - 1] ?? 'none';
  if (!allowed.weapons.includes(s.weapon)) s.weapon = allowed.weapons[0] ?? s.weapon;
  const weapon = data.gear.weapons.find((w) => w.id === s.weapon);
  const off = data.gear.weapons.find((w) => w.id === s.offhand);
  const offOk = off ? allowed.dualWield && off.hands === 1 && allowed.weapons.includes(off.id) : allowed.offhands.includes(s.offhand);
  if (weapon?.hands === 2) s.offhand = 'none';
  else if (!offOk) s.offhand = allowed.offhands[0] ?? 'none';
}

/** Choose a specialisation. The commander keeps the gear already worn. Only gear the new calling forbids is swapped. */
export function takeSpec(data: GameData, sheet: Sheet, specId: string): Sheet {
  const next: Sheet = { ...sheet, specId };
  fitGear(data, next);
  return next;
}

export function heroTemplate(data: GameData, sheet: Sheet): UnitTemplate {
  const cls = classOf(data, sheet);
  const spec = specOf(data, sheet);
  const d = derive(data, sheet);
  return {
    id: HERO_TEMPLATE_ID,
    name: sheet.name,
    title: spec ? `${spec.name} ${cls.name}` : cls.name,
    role: spec?.role ?? cls.role ?? 'damage',
    shape: cls.shape ?? 'star',
    maxHp: d.maxHp,
    move: d.move,
    initiative: d.initiative,
    defence: d.defence,
    vision: d.vision,
    abilities: d.abilities,
    passives: d.passives,
    ...(spec?.minion ? { minion: bondOf(data, sheet) ?? spec.minion } : {}),
  };
}

/**
 * Build the content and options for one battle: enemies scaled to the mission's level,
 * companions scaled to the hero's, and the hero built from the sheet.
 */
export function buildBattle(base: Content, data: GameData, mission: MissionData, sheet: Sheet, companions?: readonly string[], enemyLevel?: number): { content: Content; opts: GameOptions } {
  const d = derive(data, sheet);
  const enemyIds = new Set(mission.enemies.map((e) => e.templateId));
  const templates: Record<string, UnitTemplate> = {};
  for (const [id, t] of Object.entries(base.templates)) {
    if (enemyIds.has(id)) templates[id] = scaleTemplate(t, enemyLevel ?? mission.level);
    else if (id.startsWith(FORM_PREFIX)) templates[id] = scaleTemplate(t, d.level, d.formHpMult, d.formDamageMult);
    else templates[id] = scaleTemplate(t, d.level, d.companionHpMult);
  }
  templates[HERO_TEMPLATE_ID] = heroTemplate(data, sheet);
  // The chosen companions fill the mission's companion slots in order. Without a valid choice the mission's own party stands.
  const picked = companions && validParty(base, mission, companions) ? [...companions] : undefined;
  let next = 0;
  const party: PartyMember[] = mission.party.map((slot) => {
    if (slot.hero) return { templateId: HERO_TEMPLATE_ID, name: sheet.name, hero: true, items: d.startItems };
    const templateId = picked ? (picked[next++] ?? slot.templateId) : slot.templateId;
    const t = base.templates[templateId];
    return { templateId, name: (picked ? undefined : slot.name) ?? t?.name ?? templateId, morale: d.companionMorale };
  });
  // Companions past the mission's own places march too. The field finds them ground near the commander.
  for (const templateId of picked?.slice(next) ?? []) party.push({ templateId, name: base.templates[templateId]?.name ?? templateId, morale: d.companionMorale });
  // The enemy host is sized to who leads: a specialisation's own entry first, then the class's.
  const forClass = <T>(table: Record<string, T> | undefined): T | undefined => (sheet.specId ? table?.[`${sheet.classId}/${sheet.specId}`] : undefined) ?? table?.[sheet.classId];
  const muster = forClass(mission.enemyHpByClass);
  const bite = forClass(mission.enemyDamageByClass);
  return {
    content: { ...base, templates },
    opts: { party, enemyMorale: d.enemyMorale, ...(mission.twist ? { twist: mission.twist } : {}), ...(muster ? { enemyHp: muster } : {}), ...(bite ? { enemyDamage: bite } : {}) },
  };
}

/** The companion templates a mission fields when the player makes no choice. */
export function defaultParty(mission: MissionData): string[] {
  return mission.party.filter((s) => !s.hero).map((s) => s.templateId);
}

/** The party offered to a hero before the player chooses: the class's own suggestion when it fits the mission, else the mission's. */
export function suggestedParty(base: Content, data: GameData, mission: MissionData, sheet: Sheet): string[] {
  // Some missions keep their own party, where a healer is worth more than a second spellcaster.
  const want = mission.practice || mission.keepParty ? undefined : classOf(data, sheet).party;
  return want && validParty(base, mission, want) ? [...want] : defaultParty(mission);
}

/** How many companions may march: at least the mission's own places, and at most nine beside the commander. */
export function partyRoom(mission: MissionData): { min: number; max: number } {
  const min = mission.party.filter((s) => !s.hero).length;
  return { min, max: Math.max(min, MAX_PARTY - 1) };
}

/** A chosen party must fill every companion slot, may add more up to the largest party, and holds different, known units. */
export function validParty(base: Content, mission: MissionData, companions: readonly string[]): boolean {
  const { min, max } = partyRoom(mission);
  return companions.length >= min && companions.length <= max && new Set(companions).size === companions.length && companions.every((id) => !!base.templates[id] && id !== HERO_TEMPLATE_ID && !id.startsWith(FORM_PREFIX));
}

export const companionSchema = z.object({
  id: z.string(),
  templateId: z.string(),
  calling: z.string(),
  personal: z.boolean().optional(),
  trait: z.string().optional(),
  about: z.string().optional(),
  /** What the World Bible says of the companion, where it says anything. The painted art is checked against these. */
  raceId: z.string().max(30).optional(),
  classId: z.string().max(30).optional(),
  specId: z.string().max(30).optional(),
  /** The gender of a ready-made companion. It picks between the two paintings of a people and class, and changes nothing else. */
  gender: z.enum(['f', 'm']).optional(),
  /** The campaign mission whose first win brings this companion to the company. With none, the companion is there from the start. */
  joins: z.string().max(40).optional(),
  /** This companion's race and class are the player's to choose at the start of a game. Nothing is chosen for them. */
  chooses: z.boolean().optional(),
  /** The calling one who chooses begins with. The player can change it between battles. */
  /** The calling a seat begins with. A seat may begin as a named character of its own: the name is the one it fights under. */
  starter: z.object({ raceId: z.string().max(30), classId: z.string().max(30), look: z.string().max(30).optional(), specId: z.string().max(30), gender: z.enum(['f', 'm']).optional(), name: z.string().min(1).max(20).optional() }).optional(),
  /** The people a ready-made companion belongs to, where it is not one a player may pick. Shown on the card. */
  people: z.string().max(30).optional(),
  /** The companion's own words, said once a battle each: at the start, after a win, when left to hold and when an enemy surrenders. */
  voice: z.object({ battleStart: z.string().max(140), afterWin: z.string().max(140), hold: z.string().max(140), surrender: z.string().max(140) }).partial().optional(),
  /** The ability the companion keeps under any calling. */
  gift: z.object({ ability: z.string().max(40), desc: z.string().max(160).optional(), reach: z.literal('basic').optional() }).optional(),
});
export type Companion = z.infer<typeof companionSchema>;

/** True when a companion marches with a save: there from the start, or the mission that brings them has been won. */
export const hasJoined = (c: Pick<Companion, 'joins'>, wins: Readonly<Record<string, unknown>> | undefined): boolean => !c.joins || wins?.[c.joins] !== undefined;

/** The companions a won mission brings to the company. A mission won before brings no one again. */
export const joinsAfter = (roster: readonly Companion[], missionId: string, winsBefore: Readonly<Record<string, unknown>> | undefined): Companion[] =>
  winsBefore?.[missionId] !== undefined ? [] : roster.filter((c) => c.joins === missionId);

/** The next companion still to join a save, in the order of the campaign. */
export function nextToJoin(roster: readonly Companion[], order: readonly string[], wins: Readonly<Record<string, unknown>> | undefined): Companion | undefined {
  return roster
    .filter((c) => c.joins && order.includes(c.joins) && !hasJoined(c, wins))
    .sort((a, b) => order.indexOf(a.joins!) - order.indexOf(b.joins!))[0];
}

/** A ready Wizard named for the player, for the Quick start button. */
export function quickStartSheet(name: string): Sheet {
  return {
    v: 1,
    name,
    raceId: 'human',
    freeLean: ['int', 'vig'],
    classId: 'wizard',
    stats: { str: 2, agi: 6, vig: 6, int: 8, spi: 6, pre: 6 },
    traits: ['mind-over-matter', 'unshakeable-doggedness'],
    backgroundId: 'scholar',
    armour: 'cloth',
    weapon: 'staff',
    offhand: 'none',
    banner: { colour: 'brass', crest: 'star' },
    xp: 0,
    talents: {},
  };
}
