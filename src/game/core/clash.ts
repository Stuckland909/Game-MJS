import { planOrders } from './ai';
import { activeUnits, getUnit, hasStatus, isActive, seesUnit, visibleHexes } from './board';
import { abilitiesOf, canTarget, chargesLeft, reachOf, sightOf, template, type Content } from './game';
import { distance } from './hex';
import type { AbilityDef, GameEvent, GameState, Order, StatusKind, Unit } from './types';

/**
 * The first-person clash. The commander faces one enemy and trades ability choices with it.
 * Each exchange is one ordinary turn, resolved by the ordinary rules: the choice becomes the
 * commander's order, the companions keep the orders they were given, and the captains order
 * the rest. Nothing here changes a result, so saves, codes and replays work as before.
 */

/** Why a choice is closed, when it is. */
export type Closed = 'stunned' | 'cooldown' | 'spent' | 'silenced' | 'range';

export interface ClashChoice {
  ability: AbilityDef;
  /** A strike is aimed at the foe in front. A guard is used on the commander. An aid is used on the friend the commander has turned to. */
  aim: 'strike' | 'guard' | 'aid';
  open: boolean;
  closed?: Closed;
  /** Turns until it is ready again. */
  wait: number;
  /** Uses left this battle, when the ability has a limit. */
  left?: number;
}

/** What one exchange did, read from the turn's events. */
export interface Exchange {
  /** Damage the commander did to the foe in front. */
  dealt: number;
  /** Damage the foe in front did to the commander. */
  taken: number;
  /** Damage the commander took from anyone else. */
  takenElsewhere: number;
  /** HP the commander got back. */
  healed: number;
  /** Conditions put on each of the two this turn. */
  onFoe: StatusKind[];
  onHero: StatusKind[];
  foeFell: boolean;
  foeYielded: boolean;
  heroFell: boolean;
  /** The commander's choice did not land: the foe moved out of reach or was already down. */
  missed: boolean;
  /** A taunt pulled the commander's strike onto another enemy, for this much damage. */
  pulled?: number;
  /** The unit id of the enemy the strike was pulled onto. */
  pulledTo?: string;
  /** The foe in front had already fallen or left when the commander's blow came. */
  gone?: true;
  /** What the commander's aid did for a friend other than themselves, when the choice was an aid. */
  aid?: { healed: number; statuses: StatusKind[]; /** The friend had fallen or stepped out of reach, so the aid did not arrive. */ lost: boolean };
}

/** The enemy whose taunt holds the commander, if it still stands. Strikes within its reach go to it. */
export function taunter(state: GameState, hero: Unit): Unit | undefined {
  const taunt = hero.statuses.find((s) => s.kind === 'taunt' && s.turns > 0 && s.sourceId);
  const by = taunt?.sourceId ? getUnit(state, taunt.sourceId) : undefined;
  return by && isActive(by) && by.side !== hero.side ? by : undefined;
}

export function heroOf(state: GameState): Unit | undefined {
  return state.units.find((u) => u.side === 'player' && u.isHero && isActive(u));
}

function ready(u: Unit, ab: AbilityDef): Closed | undefined {
  if (hasStatus(u, 'stun')) return 'stunned';
  if ((u.cooldowns[ab.id] ?? 0) > 0) return 'cooldown';
  if (chargesLeft(u, ab) <= 0) return 'spent';
  if (ab.spell && hasStatus(u, 'silence')) return 'silenced';
  return undefined;
}

/** Can the commander reach this foe with this ability from where they stand? */
function reaches(state: GameState, hero: Unit, foe: Unit, ab: AbilityDef): boolean {
  return ab.target === 'enemy' && distance(hero.pos, foe.pos) <= reachOf(state, ab) && canTarget(hero, foe);
}

/**
 * The enemies a clash may be fought against: seen, and within reach of a strike that is ready.
 * An enemy whose taunt holds the commander comes first, then the nearest, then the most hurt.
 */
export function clashFoes(content: Content, state: GameState): Unit[] {
  const hero = heroOf(state);
  if (!hero || state.outcome !== 'ongoing') return [];
  const seen = visibleHexes(state, 'player', (u) => sightOf(state, template(content, u).vision));
  // A stunned commander still faces the foe and stands the turn out.
  const strikes = abilitiesOf(content, hero).filter((ab) => ab.target === 'enemy' && [undefined, 'stunned'].includes(ready(hero, ab)));
  const pull = taunter(state, hero)?.id;
  return activeUnits(state, 'enemy')
    .filter((f) => seesUnit(state, 'player', seen, f) && strikes.some((ab) => reaches(state, hero, f, ab)))
    .sort((a, b) => Number(b.id === pull) - Number(a.id === pull) || distance(hero.pos, a.pos) - distance(hero.pos, b.pos) || a.hp / a.maxHp - b.hp / b.maxHp || a.id.localeCompare(b.id));
}

/** The next enemy within reach, going round the list. With one enemy, or none, there is nothing to turn to. */
export function cycleFoe(foes: readonly Unit[], currentId: string, step: 1 | -1 = 1): Unit | undefined {
  if (!foes.length) return undefined;
  const at = foes.findIndex((f) => f.id === currentId);
  // An enemy that has left the list gives way to the first one in it.
  return at < 0 ? foes[0] : foes[(at + step + foes.length) % foes.length];
}

/** The choice a new clash starts on: the first strike that is open, or else anything that is. */
/** The next friend round the list, as the enemies are turned through. */
export const cycleFriend = cycleFoe;

export function firstChoice(choices: readonly ClashChoice[]): ClashChoice | undefined {
  return choices.find((c) => c.open && c.aim === 'strike') ?? choices.find((c) => c.open);
}

/** Can the commander's aid reach this friend from where they stand? The commander is always within their own reach. */
function aids(state: GameState, hero: Unit, friend: Unit | undefined, ab: AbilityDef): boolean {
  return !!friend && isActive(friend) && friend.side === hero.side && distance(hero.pos, friend.pos) <= reachOf(state, ab);
}

/** The friends an aid may go to: the commander first, then everyone else on their side who still stands. */
export function clashFriends(state: GameState): Unit[] {
  const hero = heroOf(state);
  return hero ? [hero, ...activeUnits(state, 'player').filter((u) => u.id !== hero.id)] : [];
}

/**
 * The friend a new clash turns to: the most hurt one a ready aid can reach. With nobody hurt,
 * or no aid to give, it is the commander.
 */
export function friendInNeed(content: Content, state: GameState, hero: Unit): Unit {
  const aid = abilitiesOf(content, hero).filter((ab) => ab.target === 'ally' && !ready(hero, ab));
  let best = hero;
  for (const f of clashFriends(state)) {
    if (!aid.some((ab) => aids(state, hero, f, ab))) continue;
    if (f.hp / f.maxHp < best.hp / best.maxHp) best = f;
  }
  return best;
}

/**
 * Every choice the commander has: strikes on the foe in front, abilities used on themselves,
 * and aid for the friend they have turned to. With no friend named, aid goes to the commander.
 */
export function clashChoices(content: Content, state: GameState, hero: Unit, foe: Unit, friend: Unit = hero): ClashChoice[] {
  const out: ClashChoice[] = [];
  for (const ab of abilitiesOf(content, hero)) {
    if (ab.target !== 'enemy' && ab.target !== 'self' && ab.target !== 'ally') continue;
    const aim = ab.target === 'enemy' ? 'strike' : ab.target === 'self' ? 'guard' : 'aid';
    const far = aim === 'strike' ? !reaches(state, hero, foe, ab) : aim === 'aid' && !aids(state, hero, friend, ab);
    const closed = ready(hero, ab) ?? (far ? 'range' : undefined);
    const choice: ClashChoice = { ability: ab, aim, open: !closed, wait: hero.cooldowns[ab.id] ?? 0 };
    if (closed) choice.closed = closed;
    if (ab.charges !== undefined) choice.left = Math.max(0, chargesLeft(hero, ab));
    out.push(choice);
  }
  return out;
}

/** The commander's order for one exchange. With no ability the commander holds their ground. */
export function clashOrder(hero: Unit, foe: Unit, choice?: ClashChoice, friend: Unit = hero): Order {
  if (!choice || !choice.open) return { unitId: hero.id, path: [] };
  return { unitId: hero.id, path: [], abilityId: choice.ability.id, targetId: choice.aim === 'strike' ? foe.id : choice.aim === 'aid' ? friend.id : hero.id };
}

/**
 * The whole side's orders for one exchange: the commander's choice, the orders the player
 * already gave on the board, and the captains' orders for everyone left.
 */
export function clashOrders(content: Content, state: GameState, heroOrder: Order, given: readonly Order[]): Order[] {
  const orders = new Map<string, Order>();
  for (const o of planOrders(content, state, 'player', 'normal', 1)) orders.set(o.unitId, o);
  for (const o of given) orders.set(o.unitId, o);
  orders.set(heroOrder.unitId, heroOrder);
  return [...orders.values()];
}

/** Read one exchange out of a turn's events. Name the friend when the commander's choice was an aid for someone else. */
export function exchangeOf(events: readonly GameEvent[], heroId: string, foeId: string, friendId?: string): Exchange {
  const x: Exchange = { dealt: 0, taken: 0, takenElsewhere: 0, healed: 0, onFoe: [], onHero: [], foeFell: false, foeYielded: false, heroFell: false, missed: false };
  const note = (list: StatusKind[], kind: StatusKind): void => {
    if (!list.includes(kind)) list.push(kind);
  };
  let pulledTo: string | undefined;
  const aid = friendId && friendId !== heroId ? { healed: 0, statuses: [] as StatusKind[], lost: false } : undefined;
  if (aid) x.aid = aid;
  for (const e of events) {
    switch (e.t) {
      case 'taunted':
        if (e.unitId === heroId && e.byId !== foeId) {
          pulledTo = e.byId;
          x.pulledTo = e.byId;
          x.pulled = 0;
        }
        break;
      case 'damage':
        if (e.sourceId === heroId && e.targetId === foeId) x.dealt += e.amount;
        else if (e.sourceId === heroId && e.targetId === pulledTo) x.pulled = (x.pulled ?? 0) + e.amount;
        else if (e.targetId === heroId && e.sourceId === foeId) x.taken += e.amount;
        else if (e.targetId === heroId) x.takenElsewhere += e.amount;
        break;
      case 'heal':
        if (e.targetId === heroId) x.healed += e.amount;
        else if (aid && e.targetId === friendId && e.sourceId === heroId) aid.healed += e.amount;
        break;
      case 'status':
        if (e.targetId === foeId) note(x.onFoe, e.kind);
        else if (e.targetId === heroId) note(x.onHero, e.kind);
        else if (aid && e.targetId === friendId) note(aid.statuses, e.kind);
        break;
      case 'fall':
        if (e.unitId === foeId) x.foeFell = true;
        else if (e.unitId === heroId) x.heroFell = true;
        break;
      case 'surrender':
        if (e.unitId === foeId) x.foeYielded = true;
        break;
      case 'out-of-range':
        if (e.unitId === heroId && aid && e.targetId === friendId) aid.lost = true;
        else if (e.unitId === heroId) x.missed = true;
        break;
      case 'target-gone':
        if (e.unitId === heroId && aid && e.targetId === friendId) aid.lost = true;
        else if (e.unitId === heroId) {
          x.missed = true;
          if (e.targetId === foeId) x.gone = true;
        }
        break;
      default:
        break;
    }
  }
  return x;
}

/** Is the foe still in front after the exchange: standing, seen and within reach of a ready strike? */
export function stillFacing(content: Content, state: GameState, foeId: string): boolean {
  const foe = getUnit(state, foeId);
  return !!foe && clashFoes(content, state).some((f) => f.id === foe.id);
}
