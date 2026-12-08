import { activeUnits, hasStatus, inSupply, moveAllowance, other, pathTo, passable, reachable, terrainAt, unitAt } from './board';
import { abilitiesOf, canTarget, chargesLeft, hitDamage, reachOf, template, type Content } from './game';
import { distance, key, neighbours, type Hex } from './hex';
import { hashSeed, Rng } from './rng';
import { TERRAIN, type AbilityDef, type Difficulty, type Effect, type GameState, type Order, type Side, type Unit } from './types';

interface Plan {
  dest: Hex;
  abilityId?: string;
  targetId?: string;
  targetHex?: Hex;
  score: number;
}

const CAUTION: Record<Difficulty, number> = { easy: 0, normal: 0.08, hard: 0.12 };
const NOISE: Record<Difficulty, number> = { easy: 18, normal: 4, hard: 0 };

function bestDamage(content: Content, u: Unit): { amount: number; range: number } {
  let amount = 0;
  let range = 1;
  for (const ab of template(content, u).abilities) {
    if (ab.target !== 'enemy') continue;
    const dmg = ab.effects.reduce((s, e) => s + (e.kind === 'damage' ? e.amount : e.kind === 'dot' ? e.amount * e.turns : 0), 0);
    if (dmg > amount) amount = dmg;
    // A once-a-battle skill that does no harm, such as a silence, is no reason to stand back.
    if (ab.charges !== undefined && dmg === 0) continue;
    range = Math.max(range, ab.range);
  }
  return { amount, range };
}

/** Rough sum of damage the other side could bring to a hex next turn. */
function danger(content: Content, state: GameState, side: Side, h: Hex): number {
  let total = 0;
  for (const o of activeUnits(state, other(side))) {
    if (o.decoy) continue;
    const { amount, range } = bestDamage(content, o);
    if (distance(o.pos, h) <= template(content, o).move + range) total += amount;
  }
  return total;
}

/** What the planner believes a unit's HP to be. A decoy looks like the real thing. */
function apparentHp(content: Content, u: Unit): number {
  return u.decoy ? template(content, u).maxHp : u.hp;
}

function effectValue(content: Content, state: GameState, u: Unit, from: Hex, e: Effect, target: Unit | undefined, difficulty: Difficulty, focus: Map<string, number>): number {
  const ghost: Unit = { ...u, pos: from };
  const foes = activeUnits(state, other(u.side));
  switch (e.kind) {
    case 'damage': {
      if (!target) return 0;
      const dmg = hitDamage(content, state, ghost, target, e.amount, e.dtype).amount;
      const already = focus.get(target.id) ?? 0;
      const hp = apparentHp(content, target);
      let v = Math.min(dmg, Math.max(0, hp - already));
      if (difficulty !== 'easy' && dmg + already >= hp) v += 25 + (target.isHero ? 25 : 0);
      if (difficulty === 'hard' && already > 0) v += 6;
      return v;
    }
    case 'dot':
      return target ? e.amount * e.turns * 0.8 : 0;
    case 'heal': {
      if (!target) return 0;
      const missing = target.maxHp - target.hp;
      return missing < 4 ? -5 : Math.min(e.amount, missing) * (target.isHero && target.hp < target.maxHp * 0.6 ? 2 : 1.2);
    }
    case 'shield':
    case 'ward':
      return target && danger(content, state, u.side, target.pos) > 0 && !target.statuses.some((s) => s.kind === e.kind) ? e.amount * 0.8 : -2;
    case 'dr':
      return target && danger(content, state, u.side, target.pos) > 0 && !hasStatus(target, 'dr') ? e.percent * 0.25 : -2;
    case 'convert':
      return target && danger(content, state, u.side, target.pos) > 20 && !hasStatus(target, 'convert') ? 14 : -2;
    case 'stun':
      return target && !hasStatus(target, 'stun') ? 14 * e.turns : 0;
    case 'silence':
      return target && !hasStatus(target, 'silence') && template(content, target).abilities.some((a) => a.spell) ? 12 * e.turns : 0;
    case 'root':
    case 'slow':
      return target && !hasStatus(target, e.kind) ? 6 * e.turns : 0;
    case 'haste':
      return target && !hasStatus(target, 'haste') ? 5 : -2;
    case 'taunt': {
      const near = foes.filter((x) => distance(x.pos, from) <= 3).length;
      return near * 9 - 4;
    }
    case 'cleanse':
      return target?.statuses.some((s) => s.kind === 'dot') ? 10 : -3;
    case 'dispel':
      return target?.statuses.some((s) => ['shield', 'ward', 'dr', 'haste', 'stealth'].includes(s.kind)) ? 12 : -3;
    case 'knockback':
      return 4;
    case 'swap':
      return target && target.hp < target.maxHp * 0.5 && danger(content, state, u.side, target.pos) > danger(content, state, u.side, from) ? 14 : -4;
    case 'stealth':
      return target && !hasStatus(target, 'stealth') ? 6 : -2;
    case 'summon':
    case 'minion':
      return 16;
    case 'decoy':
      return 10;
    case 'transform':
      return hasStatus(u, 'transform') ? -20 : 12;
    case 'resurrect':
      return 40;
    case 'terrain':
      return 3;
    case 'portal':
      return -5;
    case 'conjure':
      return (target?.items?.length ?? 0) < 2 ? 6 : -4;
    case 'rewind': {
      if (!target) return 0;
      return target.state === 'fallen' ? 45 : -10;
    }
    case 'movement':
      return e.mode === 'glide' ? (hasStatus(u, 'glide') ? -3 : 3) : 2;
    case 'rest':
      return -8;
    case 'morale':
      return target && !target.isHero ? e.amount * 2 : 0;
    case 'tame':
      // Weighed where the plan is built, since the worth depends on the beast on the hex.
      return 0;
    case 'calm': {
      // Worth a turn only once a foe has built a real lead in threat.
      const top = Math.max(0, ...activeUnits(state, other(u.side)).map((x) => x.threat));
      return top >= 25 ? 9 : -6;
    }
    case 'recoil':
      return -3;
    case 'drain':
      return u.hp < u.maxHp ? 4 : 0;
  }
}

function abilityValue(content: Content, state: GameState, u: Unit, from: Hex, ab: AbilityDef, target: Unit | undefined, centre: Hex, difficulty: Difficulty, focus: Map<string, number>): number {
  let v = 0;
  const area = ab.area ?? 0;
  for (const e of ab.effects) {
    if (area > 0 && target) {
      const harmful = ['damage', 'dot', 'stun', 'silence', 'root', 'slow', 'morale', 'dispel'].includes(e.kind);
      const helpful = ['heal', 'shield', 'ward', 'dr', 'haste', 'cleanse'].includes(e.kind);
      if (harmful || helpful) {
        for (const x of activeUnits(state, harmful ? other(u.side) : u.side)) {
          if (distance(x.pos, centre) <= area) v += effectValue(content, state, u, from, e, x, difficulty, focus);
        }
        continue;
      }
    }
    v += effectValue(content, state, u, from, e, target, difficulty, focus);
  }
  // Translation rule: enemies favour the unit holding the most threat within reach.
  // A unit that fixates strikes whoever holds the most threat, on every difficulty.
  if (ab.target === 'enemy' && target && template(content, u).fixates) v += target.threat;
  else if (ab.target === 'enemy' && target && difficulty !== 'easy') v += target.threat * 0.15;
  if (ab.charges !== undefined) v -= 6;
  if (ab.id.startsWith('item:')) v -= 3;
  return v;
}

/** Plan one side's sealed orders. The planner never sees the other side's orders. */
export function planOrders(content: Content, state: GameState, side: Side, difficulty: Difficulty, salt = 0): Order[] {
  const rng = new Rng(hashSeed(state.seed, state.turn, side, 'ai', salt));
  const claimed = new Set<string>();
  const focus = new Map<string, number>();
  const orders: Order[] = [];
  const mine = activeUnits(state, side).sort((a, b) => template(content, b).initiative - template(content, a).initiative || a.id.localeCompare(b.id));
  const foes = activeUnits(state, other(side));
  const fallenAllies = state.units.filter((x) => x.side === side && x.state === 'fallen' && !x.summonerId);
  const goals = state.supply.filter((s) => s.capturable && s.owner !== side);
  const keeps = state.supply.filter((s) => s.capturable && s.owner === side && state.objectives.some((o) => o.kind === 'hold' && o.target === s.id));

  for (const u of mine) {
    const t = template(content, u);
    const reach = reachable(state, u, moveAllowance(u, t.move));
    // A hero's fall ends the battle, so a hurt hero steps out of reach as a person would play it.
    const guard = u.isHero ? (u.hp < u.maxHp * 0.5 ? 2.4 : 1.2) : 1;
    // An enemy that must break a line before the clock runs out cannot afford to hang back.
    const press = side === 'enemy' && state.objectives.some((o) => o.kind === 'hold-out') ? 0.35 : 1;
    const caution = CAUTION[difficulty] * (u.hp < u.maxHp * 0.4 || t.role !== 'tank' ? 1.5 : 0.6) * guard * press;
    const abilities = u.decoy ? [] : abilitiesOf(content, u).filter((ab) => (u.cooldowns[ab.id] ?? 0) === 0 && chargesLeft(u, ab) > 0 && !(ab.spell && hasStatus(u, 'silence')));
    const { range } = bestDamage(content, u);
    let best: Plan = { dest: u.pos, score: -Infinity };
    for (const node of reach.values()) {
      if (!node.land) continue;
      const h = node.hex;
      const hk = key(h);
      if (claimed.has(hk)) continue;
      let base = -danger(content, state, side, h) * caution;
      const terr = terrainAt(state, h);
      if (terr) base += TERRAIN[terr].defence * 20;
      // The fire is the player's doing. The captains keep their people out of the trees on the turn it is lit.
      if (side === 'player' && state.twist?.kind === 'fire' && state.turn === state.twist.turn - 1 && (terr === 'forest' || terr === 'brush')) base -= 40;
      const nearest = foes.reduce((m, f) => Math.min(m, distance(f.pos, h)), 99);
      base -= Math.abs(nearest - Math.max(1, range)) * 4;
      for (const g of goals) base += distance(g.pos, h) === 0 && !u.decoy ? 60 : -distance(g.pos, h) * 1.5;
      // Ground that must be held: stay on it once it is ours.
      for (const g of keeps) if (distance(g.pos, h) === 0 && !u.decoy) base += 45;
      if (!u.summonerId && !inSupply({ ...state, units: state.units.map((x) => (x.id === u.id ? { ...x, pos: h } : x)) }, { ...u, pos: h })) base -= 8;
      base += rng.next() * NOISE[difficulty];

      const options: Plan[] = [{ dest: h, score: base }];
      const ghost: Unit = { ...u, pos: h };
      for (const ab of abilities) {
        if (ab.target === 'hex' && ab.effects.some((e) => e.kind === 'tame')) {
          // Taming: the only hexes worth a try are the ones a wild beast stands on. A beast won is worth more than a shot.
          for (const w of state.wild ?? []) {
            if (w.tamedBy || distance(h, w.pos) > reachOf(state, ab)) continue;
            const reach = ab.effects.find((e) => e.kind === 'tame');
            const willing = reach?.kind === 'tame' && reach.level >= w.level && (!w.dragon || !!template(content, u).passives?.includes('dragon-speaker'));
            if (willing) options.push({ dest: h, abilityId: ab.id, targetHex: w.pos, score: base + 40 });
          }
          continue;
        }
        if (ab.target === 'hex') {
          // Hex abilities: try the free hexes beside this spot and beside the nearest foe.
          const spots = neighbours(h).filter((x) => passable(state, x) && !unitAt(state, x) && !claimed.has(key(x)) && distance(h, x) <= reachOf(state, ab));
          const spot = spots.sort((a, b) => foes.reduce((m, f) => Math.min(m, distance(f.pos, a)), 99) - foes.reduce((m, f) => Math.min(m, distance(f.pos, b)), 99))[0];
          if (!spot) continue;
          if (ab.effects.some((e) => e.kind === 'portal' || (e.kind === 'movement' && e.mode === 'blink') || e.kind === 'terrain')) continue;
          const v = abilityValue(content, state, u, h, ab, undefined, spot, difficulty, focus);
          options.push({ dest: h, abilityId: ab.id, targetHex: spot, score: base + v });
          continue;
        }
        const pool =
          ab.target === 'self'
            ? [u]
            : ab.target === 'fallen-ally'
              ? fallenAllies
              : ab.target === 'ally'
                ? [...activeUnits(state, side), ...(ab.effects.some((e) => e.kind === 'rewind') ? fallenAllies : [])]
                : foes;
        for (const target of pool) {
          const tpos = target.id === u.id ? h : target.pos;
          if (distance(h, tpos) > reachOf(state, ab)) continue;
          if (ab.target === 'enemy' && !canTarget(ghost, target)) continue;
          const v = abilityValue(content, state, u, h, ab, target, tpos, difficulty, focus);
          options.push({ dest: h, abilityId: ab.id, targetId: target.id, score: base + v });
        }
      }
      for (const p of options) if (p.score > best.score) best = p;
    }
    if (difficulty === 'easy' && rng.next() < 0.15) best = { dest: best.dest, score: best.score };
    claimed.add(key(best.dest));
    const order: Order = { unitId: u.id, path: pathTo(reach, best.dest) };
    if (best.abilityId) {
      order.abilityId = best.abilityId;
      if (best.targetId) order.targetId = best.targetId;
      if (best.targetHex) {
        order.targetHex = best.targetHex;
        claimed.add(key(best.targetHex));
      }
      const ab = abilities.find((a) => a.id === best.abilityId);
      const target = foes.find((f) => f.id === best.targetId);
      if (ab && target) {
        const dmg = ab.effects.reduce((s, e) => s + (e.kind === 'damage' ? hitDamage(content, state, { ...u, pos: best.dest }, target, e.amount, e.dtype).amount : 0), 0);
        focus.set(target.id, (focus.get(target.id) ?? 0) + dmg);
      }
    }
    orders.push(order);
  }
  return orders;
}
