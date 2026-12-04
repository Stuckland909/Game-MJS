import { missionSchema, unitTemplatesSchema, type MissionData } from '../core/schemas';
import type { Content } from '../core/game';
import unitsRaw from './units.json';
import m1 from './missions/m1-laying-plans.json';

const templates = unitTemplatesSchema.parse(unitsRaw);

export const content: Content = {
  templates: Object.fromEntries(templates.map((t) => [t.id, t])),
};

export const missions: MissionData[] = [m1].map((m) => missionSchema.parse(m)).sort((a, b) => a.order - b.order);

export function getMission(id: string): MissionData {
  const m = missions.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown mission ${id}`);
  return m;
}
