import { getUnit } from '../core/board';
import { ability, type Content } from '../core/game';
import { axialToOffset, type Hex } from '../core/hex';
import type { DamageType, GameEvent, GameState } from '../core/types';

/** Escape any string before it goes into HTML. Content, saves and codes all pass through here. */
export function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);
}

export const DAMAGE_LABEL: Record<DamageType, string> = {
  physical: 'physical',
  fire: 'fire',
  frost: 'water and frost',
  wind: 'wind',
  earth: 'earth',
  shadow: 'shadow',
  holy: 'holy',
  arcane: 'arcane',
};

export function grid(h: Hex): string {
  const [c, r] = axialToOffset(h);
  return `${String.fromCharCode(65 + c)}${r + 1}`;
}

/** Turn events into the lines of a printed turn report. Returns HTML (already escaped). */
export function reportLines(content: Content, before: GameState, after: GameState, events: GameEvent[], visible: (unitId: string) => boolean): string[] {
  const name = (id: string): string => {
    const u = getUnit(after, id) ?? getUnit(before, id);
    if (!u) return 'someone';
    return u.side === 'enemy' ? `the enemy ${u.name}` : u.name;
  };
  const N = (id: string): string => esc(cap(name(id)));
  const n = (id: string): string => esc(name(id));
  const lines: string[] = [];
  let hidden = 0;
  for (const e of events) {
    switch (e.t) {
      case 'turn':
      case 'status':
        break;
      case 'dot':
        lines.push(`${N(e.unitId)} suffers ${e.amount} ${DAMAGE_LABEL[e.dtype]} damage over time.`);
        break;
      case 'stunned':
        lines.push(`${N(e.unitId)} is stunned and loses the turn.`);
        break;
      case 'move':
        if (!visible(e.unitId)) {
          hidden++;
          break;
        }
        lines.push(`${N(e.unitId)} moves from ${grid(e.from)} to ${grid(e.to)}.`);
        break;
      case 'blocked':
        if (!visible(e.unitId)) break;
        lines.push(
          e.reason === 'occupied'
            ? `${N(e.unitId)} finds the way blocked by ${e.byId ? n(e.byId) : 'another unit'} and halts at ${grid(e.at)}.`
            : e.reason === 'zone'
              ? `${N(e.unitId)} is engaged by the enemy and halts at ${grid(e.at)}.`
              : `${N(e.unitId)} cannot cross the ground and halts at ${grid(e.at)}.`,
        );
        break;
      case 'taunted':
        lines.push(`${N(e.unitId)} is goaded into attacking ${n(e.byId)}.`);
        break;
      case 'ability': {
        const u = getUnit(after, e.unitId);
        const ab = u ? ability(content, u, e.abilityId) : undefined;
        const abName = ab?.name ?? e.abilityId;
        lines.push(e.targetId === e.unitId ? `${N(e.unitId)} uses ${esc(abName)}.` : `${N(e.unitId)} uses ${esc(abName)} on ${n(e.targetId)}.`);
        break;
      }
      case 'out-of-range': {
        lines.push(`${N(e.unitId)} finds ${n(e.targetId)} out of reach. The order fails.`);
        break;
      }
      case 'target-gone':
        lines.push(`${N(e.unitId)} finds no target. The order fails.`);
        break;
      case 'damage':
        lines.push(
          `${N(e.targetId)} takes ${e.amount} ${DAMAGE_LABEL[e.dtype]} damage${e.flanked ? ' (flanked)' : ''}${e.absorbed ? `, ${e.absorbed} absorbed by a ward` : ''}.`,
        );
        break;
      case 'heal':
        lines.push(`<span class="good">${N(e.targetId)} recovers ${e.amount} HP.</span>`);
        break;
      case 'cleanse':
        lines.push(`${N(e.targetId)} is cleansed of ${e.removed} lingering effect${e.removed === 1 ? '' : 's'}.`);
        break;
      case 'knockback':
        lines.push(`${N(e.targetId)} is thrown back to ${grid(e.to)}.`);
        break;
      case 'fall':
        lines.push(`<span class="kill">${N(e.unitId)} falls.</span>`);
        break;
      case 'supply':
        lines.push(`${N(e.unitId)} is cut off from supply.`);
        break;
      case 'surrounded':
        lines.push(`${N(e.unitId)} is surrounded.`);
        break;
      case 'morale':
        lines.push(`${N(e.unitId)}: morale ${e.morale} of 10.`);
        break;
      case 'surrender':
        lines.push(`<span class="kill">${N(e.unitId)} lays down arms and surrenders.</span>`);
        break;
      case 'capture':
        lines.push(`<span class="good">The ${esc(e.supplyId.replace(/-/g, ' '))} changes hands. It now supplies ${e.side === 'player' ? 'your side' : 'the enemy'}.</span>`);
        break;
      case 'outcome':
        lines.push(`<strong>${e.outcome === 'victory' ? 'VICTORY.' : 'DEFEAT.'}</strong>`);
        break;
    }
  }
  if (hidden > 0) lines.push(`Scouts report ${hidden === 1 ? 'movement' : `${hidden} movements`} in the fog.`);
  return lines;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
