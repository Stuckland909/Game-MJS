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
export function reportLines(
  content: Content,
  before: GameState,
  after: GameState,
  events: GameEvent[],
  visible: (unitId: string) => boolean,
  twists: Record<string, { warning: string; arrives: string; ends?: string | undefined } | undefined> = {},
): string[] {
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
        lines.push(`${N(e.unitId)}: morale ${Math.min(10, e.morale)} of 10.`);
        break;
      case 'surrender':
        lines.push(`<span class="kill">${N(e.unitId)} lays down arms and surrenders.</span>`);
        break;
      case 'capture':
        lines.push(`<span class="good">The ${esc(e.supplyId.replace(/-/g, ' '))} changes hands. It now supplies ${e.side === 'player' ? 'your side' : 'the enemy'}.</span>`);
        break;
      case 'fx': {
        const line = fxLine(e, N, n);
        if (line) lines.push(line);
        break;
      }
      case 'twist': {
        const words = twists[e.kind]?.[e.phase];
        if (words) lines.push(`<span class="twist"><strong>The Chronicler:</strong> ${esc(words)}</span>`);
        break;
      }
      case 'outcome':
        lines.push(`<strong>${e.outcome === 'victory' ? 'VICTORY.' : 'DEFEAT.'}</strong>`);
        break;
    }
  }
  if (hidden > 0) lines.push(`Scouts report ${hidden === 1 ? 'movement' : `${hidden} movements`} in the fog.`);
  return lines;
}

type FxEvent = Extract<GameEvent, { t: 'fx' }>;

function fxLine(e: FxEvent, N: (id: string) => string, n: (id: string) => string): string {
  const who = e.unitId ? N(e.unitId) : '';
  const tgt = e.targetId ? n(e.targetId) : '';
  const at = e.hex ? grid(e.hex) : '';
  const name = esc(e.name ?? '');
  switch (e.fx) {
    case 'silenced':
      return `${who} is silenced and cannot cast ${name}.`;
    case 'hidden':
      return `${who} cannot find ${tgt}, who is hidden. The order fails.`;
    case 'no-charges':
      return `${who} has no uses of ${name} left.`;
    case 'summon':
      return `<span class="good">${who} summons a ${name} at ${at}.</span>`;
    case 'vanish':
      return `${who} vanishes.`;
    case 'decoy':
      return `${who} leaves a decoy at ${at}.`;
    case 'transform':
      return `${who} changes shape and becomes a ${name}.`;
    case 'revert':
      return `${who} returns to their own shape.`;
    case 'resurrect':
      return `<span class="good">${who} raises ${tgt} with ${e.n ?? 0} HP.</span>`;
    case 'dispel':
      return `${who} strips ${e.n ?? 0} enchantment${e.n === 1 ? '' : 's'} from ${tgt}.`;
    case 'terrain':
      return `${who} reshapes the ground at ${at} into ${name}.`;
    case 'terrain-revert':
      return `The ground at ${at} settles back.`;
    case 'portal-open':
      return `<span class="good">${who} opens a portal to ${at}.</span>`;
    case 'portal':
      return `${who} steps through the portal to ${at}.`;
    case 'conjure':
      return `${who} conjures ${name} for ${tgt}.`;
    case 'rewind':
      return `<span class="good">${who} turns back time for ${tgt}.</span>`;
    case 'swap':
      return `${who} swaps places with ${tgt}.`;
    case 'blink':
      return `${who} blinks to ${at}.`;
    case 'charge':
      return `${who} charges ${tgt} and arrives at ${at}.`;
    case 'rest':
      return `${who} must rest for ${e.n ?? 1} turn${e.n === 1 ? '' : 's'}.`;
    case 'convert':
      return `${who} turns ${e.n ?? 0} damage into a slow burn.`;
    case 'ward':
      return `${who} is wrapped in a ${name} ward (${e.n ?? 0}).`;
    case 'ward-break':
      return `The ward on ${e.unitId ? n(e.unitId) : 'the unit'} breaks.`;
    case 'stealth':
      return `${who} slips out of sight.`;
    case 'revealed':
      return `${who} is revealed.`;
    case 'morale':
      return `${who} is shaken: morale ${e.n ?? 0} of 10.`;
    case 'tame':
      return `${who} tames the wild ${e.name ?? 'beast'}. It fights for the company now.`;
    case 'untamed':
      return `The wild ${e.name ?? 'beast'} will not answer ${who}. It wants a tamer of level ${e.n ?? 0}${e.name === 'Young Drake' ? ' who speaks to dragons' : ''}.`;
    case 'calm':
      return `${who} shakes off every grudge. All threat is wiped, and its eye is free to wander.`;
    case 'recoil':
      return `${who} takes ${e.n ?? 0} damage from the backlash.`;
    case 'drain':
      return `${who} drains ${e.n ?? 0} HP.`;
    case 'fizzle':
      return `${who} finds no room for the spell. It fizzles.`;
    case 'unfazed':
      return `${who} has not noticed that anything is wrong. Morale holds.`;
    case 'dogged':
      return `<span class="good">${who} refuses to fall and stands on 1 HP.</span>`;
    case 'unmoved':
      return `${who} stands like stone and is not thrown back.`;
    case 'void-touched':
      return `${who} draws on the void. ${name} is ready again at once.`;
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** What each passive does, in a line the unit card shows. */
export const PASSIVE_TEXT: Record<string, { name: string; text: string }> = {
  resolve: { name: 'Resolve', text: 'Morale loss is halved.' },
  stoneblood: { name: 'Stoneblood', text: 'Cannot be knocked back.' },
  'void-touched': { name: 'Void-touched', text: 'The first spell of the battle carries no cooldown.' },
  regen: { name: 'Self-repair', text: 'Regains 2 HP at the end of each turn.' },
  dogged: { name: 'Unshakeable Doggedness', text: 'Once per battle, a blow that would fell the unit leaves it on 1 HP.' },
  'stout-brace': { name: 'Stubborn', text: 'Bracing blocks 30% in place of 20%.' },
  'stealth-on-hold': { name: 'Scout', text: 'Holding position for a turn grants stealth.' },
  unaware: { name: 'Blissfully Unaware', text: 'Never loses morale and never surrenders. He has not noticed the danger.' },
};
