import { buildBattle, classOf, derive, fitGear, takeSpec, heroTemplate, HERO_TEMPLATE_ID, levelOf, openOptions, quickStartSheet, scaleTemplate, talentTiers, XP_PER_LEVEL, type GameData, type Sheet } from './character';
import type { Callings, CastSeat } from './calling';
import type { Content, GameOptions, PartyMember } from './game';
import { isActive } from './board';
import type { MissionData } from './schemas';
import type { GameState, UnitTemplate } from './types';

/**
 * Pass and play: two players on one device, party against party.
 * The first player holds the usual seat. The second commands the enemy seat and plans
 * on a mirrored copy of the field, so every screen works for both without change.
 */
export const RIVAL_TEMPLATE_ID = 'hero-rival';
export const DUEL_PARTY_SIZE = 3;

export interface Duellist {
  name: string;
  sheet: Sheet;
  /** Companion templates, three of them. */
  party: string[];
  /** The callings this player chose for the companions who choose. */
  callings?: Callings | undefined;
  /** One of the family as the commander: who, and the calling the sheet was made from. It travels in a posted game. */
  cast?: CastSeat | undefined;
  /** The commander's unit where it is more than the sheet makes: one of the family keeps a title, a token and a gift. */
  hero?: UnitTemplate | undefined;
}

const STURDY: Partial<Sheet> = { stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'soldier' };
const DEVOUT: Partial<Sheet> = { stats: { str: 2, agi: 6, vig: 6, int: 6, spi: 8, pre: 6 }, freeLean: ['spi', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'scholar' };
const BUILD: Record<string, Partial<Sheet>> = { warrior: STURDY, ranger: STURDY, warden: STURDY, titan: STURDY, priest: DEVOUT, rogue: STURDY, paladin: STURDY, monk: STURDY, berserker: STURDY, cleric: DEVOUT, druid: DEVOUT };

/**
 * A ready-made commander of any class at a level, with the first specialisation (unless one is named) and the first talent of each tier.
 * It is built as a player would build it: gear chosen at level 1 and kept. The balance bot fields the same commander.
 */
export function readyHero(data: GameData, classId: string, level: number, name: string, specId?: string): Sheet {
  let s: Sheet = { ...quickStartSheet(name), ...(BUILD[classId] ?? {}), classId, xp: (Math.max(1, level) - 1) * XP_PER_LEVEL, talents: {} };
  fitGear(data, s);
  if (level >= 10) {
    const spec = classOf(data, s).specs?.find((x) => (specId ? x.id === specId : x.available));
    if (spec) s = takeSpec(data, s, spec.id);
  }
  for (const tier of talentTiers(data, s)) {
    if (tier.level > level) continue;
    const first = openOptions(data, s, tier)[0];
    if (first) s.talents[String(tier.level)] = first.id;
  }
  return s;
}

/** Content and options for a duel. Companions on both sides fight at the higher of the two commanders' levels. */
export function buildDuel(base: Content, data: GameData, mission: MissionData, first: Duellist, second: Duellist): { content: Content; opts: GameOptions } {
  const level = Math.max(levelOf(first.sheet), levelOf(second.sheet));
  const templates: Record<string, UnitTemplate> = {};
  for (const [id, t] of Object.entries(base.templates)) templates[id] = scaleTemplate(t, level);
  templates[HERO_TEMPLATE_ID] = { ...(first.hero ?? heroTemplate(data, first.sheet)), id: HERO_TEMPLATE_ID };
  templates[RIVAL_TEMPLATE_ID] = { ...(second.hero ?? heroTemplate(data, second.sheet)), id: RIVAL_TEMPLATE_ID };
  const members = (d: Duellist, heroId: string): PartyMember[] => {
    const stats = derive(data, d.sheet);
    return [
      { templateId: heroId, name: d.name, hero: true, items: stats.startItems },
      ...d.party.slice(0, DUEL_PARTY_SIZE).map((t) => ({ templateId: t, name: base.templates[t]?.name ?? t, morale: stats.companionMorale })),
    ];
  };
  return { content: { ...base, templates }, opts: { party: members(first, HERO_TEMPLATE_ID), rival: members(second, RIVAL_TEMPLATE_ID) } };
}

/** The same field seen from the other seat: sides and supply owners swapped, nothing else changed. */
export function flipState(state: GameState): GameState {
  const other = (side: 'player' | 'enemy'): 'player' | 'enemy' => (side === 'player' ? 'enemy' : 'player');
  const next: GameState = structuredClone(state);
  for (const u of next.units) u.side = other(u.side);
  for (const s of next.supply) s.owner = other(s.owner);
  return next;
}

/** Who won a finished duel. Both commanders down, or the light failing, is a draw. */
export function duelResult(state: GameState): 'first' | 'second' | 'draw' | undefined {
  if (state.outcome === 'ongoing') return undefined;
  const hero = state.units.find((u) => u.isHero && u.side === 'player');
  const rival = state.units.find((u) => u.isHero && u.side === 'enemy');
  const firstDown = !hero || !isActive(hero) || !state.units.some((u) => u.side === 'player' && isActive(u) && !u.decoy);
  const secondDown = !rival || !isActive(rival) || !state.units.some((u) => u.side === 'enemy' && isActive(u) && !u.decoy);
  if (firstDown && secondDown) return 'draw';
  if (secondDown) return 'first';
  if (firstDown) return 'second';
  return 'draw';
}

export const COOP_PARTY_SIZE = 1;
/** Co-op fields two commanders, so the enemy musters a little stronger. */
export const COOP_ENEMY_HP_PCT = 15;

/**
 * Co-op: two commanders and one companion each against a computer-led mission.
 * The first player's hero and companion take the mission's first two places, the second player's the next two.
 */
export function buildCoop(base: Content, data: GameData, mission: MissionData, first: Duellist, second: Duellist): { content: Content; opts: GameOptions } {
  const built = buildBattle(base, data, mission, first.sheet);
  const templates = {
    ...built.content.templates,
    ...(first.hero ? { [HERO_TEMPLATE_ID]: { ...first.hero, id: HERO_TEMPLATE_ID } } : {}),
    [RIVAL_TEMPLATE_ID]: { ...(second.hero ?? heroTemplate(data, second.sheet)), id: RIVAL_TEMPLATE_ID },
  };
  const pair = (d: Duellist, heroId: string): PartyMember[] => {
    const stats = derive(data, d.sheet);
    const mate = d.party[0];
    return [
      { templateId: heroId, name: d.name, hero: true, items: stats.startItems },
      ...(mate ? [{ templateId: mate, name: base.templates[mate]?.name ?? mate, morale: stats.companionMorale }] : []),
    ];
  };
  const four = [...pair(first, HERO_TEMPLATE_ID), ...pair(second, RIVAL_TEMPLATE_ID)];
  // The mission's hero place goes to the first commander. The other places fill in order.
  const heroAt = Math.max(0, mission.party.findIndex((slot) => slot.hero));
  const rest = four.slice(1);
  const party = mission.party.map((_, i) => (i === heroAt ? four[0]! : rest.shift()!)).filter((m) => !!m);
  return { content: { ...base, templates }, opts: { ...built.opts, party, enemyHpPct: (built.opts.enemyHpPct ?? 0) + COOP_ENEMY_HP_PCT } };
}
