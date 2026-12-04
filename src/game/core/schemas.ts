import { z } from 'zod';

const damageType = z.enum(['physical', 'fire', 'frost', 'wind', 'earth', 'shadow', 'holy', 'arcane']);

export const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('damage'), amount: z.number().int().positive(), dtype: damageType }),
  z.object({ kind: z.literal('heal'), amount: z.number().int().positive() }),
  z.object({ kind: z.literal('dot'), amount: z.number().int().positive(), turns: z.number().int().positive(), dtype: damageType }),
  z.object({ kind: z.literal('shield'), amount: z.number().int().positive(), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('stun'), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('root'), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('slow'), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('haste'), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('taunt'), turns: z.number().int().positive() }),
  z.object({ kind: z.literal('cleanse'), amount: z.number().int().positive() }),
  z.object({ kind: z.literal('knockback'), hexes: z.number().int().positive() }),
]);

export const abilitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  desc: z.string(),
  target: z.enum(['enemy', 'ally', 'self']),
  range: z.number().int().min(0).max(8),
  cooldown: z.number().int().min(0),
  effects: z.array(effectSchema).min(1),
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
  abilities: z.array(abilitySchema).min(1),
});

export const unitTemplatesSchema = z.array(unitTemplateSchema);

const at = z.tuple([z.number().int().min(0), z.number().int().min(0)]);

export const missionSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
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
      kind: z.enum(['rout', 'capture', 'no-losses', 'turn-limit', 'hero-survives']),
      value: z.number().int().optional(),
      target: z.string().optional(),
      optional: z.boolean(),
    }),
  ).min(1),
  art: z.enum(['planning', 'economy', 'capture']),
  tutorial: z.record(z.string(), z.array(z.string())).optional(),
  debrief: z.object({ win: z.string(), loss: z.string() }),
});

export type MissionData = z.infer<typeof missionSchema>;

export const orderSchema = z.object({
  unitId: z.string().max(40),
  path: z.array(z.object({ q: z.number().int(), r: z.number().int() })).max(12),
  abilityId: z.string().max(40).optional(),
  targetId: z.string().max(40).optional(),
});

export const battleSaveSchema = z.object({
  v: z.literal(1),
  missionId: z.string().max(40),
  seed: z.number().int().nonnegative(),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  rulesVersion: z.number().int(),
  log: z.array(z.object({ player: z.array(orderSchema).max(16), enemy: z.array(orderSchema).max(16) })).max(60),
  pending: z.array(orderSchema).max(16).optional(),
});

export type BattleSave = z.infer<typeof battleSaveSchema>;
