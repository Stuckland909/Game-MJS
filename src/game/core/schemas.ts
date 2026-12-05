import { z } from 'zod';

const damageType = z.enum(['physical', 'fire', 'frost', 'wind', 'earth', 'shadow', 'holy', 'arcane']);

const pos = z.number().int().positive();
const terrainType = z.enum(['plain', 'forest', 'hill', 'brush', 'water', 'rock']);

export const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('damage'), amount: pos, dtype: damageType }),
  z.object({ kind: z.literal('heal'), amount: pos }),
  z.object({ kind: z.literal('dot'), amount: pos, turns: pos, dtype: damageType }),
  z.object({ kind: z.literal('shield'), amount: pos, turns: pos }),
  z.object({ kind: z.literal('ward'), substance: z.enum(['stone', 'tide', 'radiant', 'gale']), amount: pos, turns: pos }),
  z.object({ kind: z.literal('dr'), percent: z.number().int().min(1).max(90), turns: pos }),
  z.object({ kind: z.literal('convert'), turns: pos, over: pos }),
  z.object({ kind: z.literal('stun'), turns: pos }),
  z.object({ kind: z.literal('silence'), turns: pos }),
  z.object({ kind: z.literal('root'), turns: pos }),
  z.object({ kind: z.literal('slow'), turns: pos }),
  z.object({ kind: z.literal('haste'), turns: pos }),
  z.object({ kind: z.literal('taunt'), turns: pos }),
  z.object({ kind: z.literal('cleanse'), amount: pos }),
  z.object({ kind: z.literal('dispel'), amount: pos }),
  z.object({ kind: z.literal('knockback'), hexes: pos }),
  z.object({ kind: z.literal('swap') }),
  z.object({ kind: z.literal('stealth'), turns: pos }),
  z.object({ kind: z.literal('summon'), templateId: z.string().min(1), turns: z.number().int().min(0) }),
  z.object({ kind: z.literal('minion'), templateId: z.string().min(1) }),
  z.object({ kind: z.literal('decoy'), turns: pos }),
  z.object({ kind: z.literal('transform'), templateId: z.string(), turns: pos }),
  z.object({ kind: z.literal('resurrect'), fraction: z.number().min(0.05).max(1), hpCostFraction: z.number().min(0).max(0.9) }),
  z.object({ kind: z.literal('terrain'), terrain: terrainType, turns: pos }),
  z.object({ kind: z.literal('portal'), turns: pos }),
  z.object({ kind: z.literal('conjure'), itemId: z.string().min(1), count: pos }),
  z.object({ kind: z.literal('rewind') }),
  z.object({ kind: z.literal('movement'), mode: z.enum(['blink', 'charge', 'glide']), turns: z.number().int().min(0) }),
  z.object({ kind: z.literal('rest'), turns: pos }),
  z.object({ kind: z.literal('morale'), amount: pos }),
  z.object({ kind: z.literal('calm') }),
  z.object({ kind: z.literal('tame'), level: z.number().int().min(1).max(20) }),
  z.object({ kind: z.literal('recoil'), fraction: z.number().min(0.05).max(1) }),
  z.object({ kind: z.literal('drain'), fraction: z.number().min(0.05).max(1) }),
]);

export const abilitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  desc: z.string(),
  target: z.enum(['enemy', 'ally', 'self', 'hex', 'fallen-ally']),
  range: z.number().int().min(0).max(8),
  cooldown: z.number().int().min(0),
  effects: z.array(effectSchema).min(1),
  area: z.number().int().min(1).max(3).optional(),
  spell: z.boolean().optional(),
  charges: z.number().int().positive().optional(),
});

export const unitTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  title: z.string(),
  role: z.enum(['tank', 'healer', 'damage']),
  shape: z.enum(['circle', 'square', 'triangle', 'diamond', 'hexagon', 'star']),
  maxHp: z.number().int().positive(),
  move: z.number().int().min(1).max(6),
  initiative: z.number().int(),
  defence: z.number().min(0).max(0.6),
  vision: z.number().int().min(1).max(6),
  abilities: z.array(abilitySchema),
  resist: z.partialRecord(damageType, z.number().min(0).max(3)).optional(),
  minion: z.string().optional(),
  passives: z.array(z.string()).optional(),
  /** A boss always drops gear, and better gear. */
  boss: z.boolean().optional(),
  /** Always strikes the foe holding the most threat within reach. */
  fixates: z.boolean().optional(),
});

export const unitTemplatesSchema = z.array(unitTemplateSchema);
export const itemsSchema = z.record(z.string(), abilitySchema);

const at = z.tuple([z.number().int().min(0), z.number().int().min(0)]);

export const missionSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  /** Enemy level. Enemy HP and damage scale from it. */
  level: z.number().int().min(1).max(20).default(1),
  chapter: z.string(),
  chapterTitle: z.string(),
  title: z.string(),
  honour: z.string(),
  principle: z.string(),
  quoteId: z.string().optional(),
  briefing: z.array(z.string()).min(1),
  maxTurns: z.number().int().min(5).max(40),
  map: z.array(z.string().min(1)).min(3),
  party: z.array(z.object({ templateId: z.string(), name: z.string().optional(), hero: z.boolean().optional(), at })).min(1),
  enemies: z.array(
    z.object({ templateId: z.string(), name: z.string().optional(), at, minDifficulty: z.enum(['easy', 'normal', 'hard']).optional() }),
  ).min(1),
  supply: z.array(z.object({ id: z.string(), side: z.enum(['player', 'enemy']), at, capturable: z.boolean() })).min(2),
  objectives: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      kind: z.enum(['rout', 'capture', 'no-losses', 'turn-limit', 'hero-survives', 'hold', 'hold-out', 'spare']),
      value: z.number().int().optional(),
      target: z.string().optional(),
      optional: z.boolean(),
    }),
  ).min(1),
  art: z.enum(['planning', 'economy', 'capture', 'bloodless', 'focus', 'tempo', 'ground', 'intelligence', 'mastery', 'swift', 'unbeaten', 'energy', 'variation', 'fire']),
  /** The book of the campaign the mission belongs to. The first book ends with the letter. The second opens after it. */
  book: z.number().int().min(1).max(2).optional(),
  /** Extra enemy HP multiplier per difficulty, for balance. */
  enemyHp: z.object({ easy: z.number().min(0.3).max(3), normal: z.number().min(0.3).max(3), hard: z.number().min(0.3).max(3) }).partial().optional(),
  /** Enemy damage multipliers for one hero class. Used where enemy HP alone cannot set the pace, as in a hold-out. */
  enemyDamageByClass: z.record(z.string(), z.object({ easy: z.number().min(0.3).max(3), normal: z.number().min(0.3).max(3), hard: z.number().min(0.3).max(3) }).partial()).optional(),
  /** The three pieces of gear found on this field. Enemies drop them, and a win offers one of the three. */
  rewards: z.array(z.string().max(40)).length(3).optional(),
  /** Enemy HP multipliers for one hero class, in place of enemyHp. The host is sized to who leads, so each class meets a fair fight. */
  enemyHpByClass: z.record(z.string(), z.object({ easy: z.number().min(0.2).max(4), normal: z.number().min(0.2).max(4), hard: z.number().min(0.2).max(4) }).partial()).optional(),
  /** Spy tokens: each reads one enemy order before sealing. */
  spyTokens: z.number().int().min(0).max(9).optional(),
  /** Wild beasts on the field, each with the level a tamer needs. */
  wild: z.array(z.object({ templateId: z.string(), at, level: z.number().int().min(1).max(20), dragon: z.boolean().optional() })).max(3).optional(),
  /** Where the mission sits on the campaign map, and what the place is called. */
  place: z.string().optional(),
  mapAt: z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)]).optional(),
  tutorial: z.record(z.string(), z.array(z.string())).optional(),
  /** A practice battle: no experience, no score, nothing saved. */
  practice: z.boolean().optional(),
  /** Offer this mission's own party to every class, in place of the class's suggestion. */
  keepParty: z.boolean().optional(),
  /** The battle's one event. Announced a turn ahead, and the same for both sides. */
  twist: z
    .object({
      kind: z.enum(['storm', 'nightfall', 'reinforcements', 'wagon', 'fire']),
      turn: z.number().int().min(3).max(30),
      turns: z.number().int().min(1).max(6).optional(),
      ally: z.string().optional(),
      foe: z.string().optional(),
    })
    .optional(),
  /** The Chronicler's choice before this mission: one question, two answers, each a data modifier. */
  choice: z
    .object({
      prompt: z.string(),
      options: z
        .array(
          z.object({
            id: z.string().max(40),
            label: z.string(),
            text: z.string(),
            effect: z
              .object({
                vision: z.number().int().min(-2).max(2),
                ranged: z.number().int().min(-2).max(2),
                partyHpPct: z.number().min(-30).max(30),
                enemyHpPct: z.number().min(-30).max(30),
                enemyMorale: z.number().int().min(-4).max(4),
                ally: z.string(),
              })
              .partial(),
          }),
        )
        .length(2),
    })
    .optional(),
  debrief: z.object({ win: z.string(), loss: z.string() }),
});

export type MissionData = z.infer<typeof missionSchema>;

export const orderSchema = z.object({
  unitId: z.string().max(40),
  path: z.array(z.object({ q: z.number().int(), r: z.number().int() })).max(12),
  abilityId: z.string().max(60).optional(),
  targetId: z.string().max(40).optional(),
  targetHex: z.object({ q: z.number().int(), r: z.number().int() }).optional(),
});

export const battleSaveSchema = z.object({
  v: z.literal(1),
  missionId: z.string().max(40),
  seed: z.number().int().nonnegative(),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  rulesVersion: z.number().int(),
  log: z.array(z.object({ player: z.array(orderSchema).max(16), enemy: z.array(orderSchema).max(16) })).max(60),
  pending: z.array(orderSchema).max(16).optional(),
  /** The companions chosen for this battle. A replay needs the same ones. */
  party: z.array(z.string().max(40)).max(6).optional(),
  /** Spy tokens spent: the turn and the enemy unit whose order was read. */
  spies: z.array(z.object({ turn: z.number().int().min(1).max(60), unitId: z.string().max(40) })).max(9).optional(),
  /** The Chronicler's choice taken and the gambit accepted. A replay needs both. */
  choice: z.string().max(40).optional(),
  gambit: z.string().max(40).optional(),
});

export type BattleSave = z.infer<typeof battleSaveSchema>;
