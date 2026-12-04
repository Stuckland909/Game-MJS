import { activeUnits, hasStatus, inSupply, moveAllowance, other, pathTo, reachable, terrainAt } from './board';
import { ability as findAbility, hitDamage, template, type Content } from './game';
import { distance, key, type Hex } from './hex';
import { hashSeed, Rng } from './rng';
import { TERRAIN, type AbilityDef, type Difficulty, type GameState, type Order, type Side, type Unit } from './types';

interface Plan {
  dest: Hex;
  abilityId?: string;
  targetId?: string;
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
    range = Math.max(range, ab.range);
  }
  return { amount, range };
}

/** Rough sum of damage the other side could bring to a hex next turn. */
function danger(content: Content, state: GameState, side: Side, h: Hex): number {
  let total = 0;
  for (const o of activeUnits(state, other(side))) {
    const { amount, range } = bestDamage(content, o);
    if (distance(o.pos, h) <= template(content, o).move + range) total += amount;
  }
  return total;
}

function abilityValue(content: Content, state: GameState, u: Unit, from: Hex, ab: AbilityDef, target: Unit, difficulty: Difficulty, focus: Map<string, number>): number {
  let v = 0;
  const ghost: Unit = { ...u, pos: from };
  for (const e of ab.effects) {
    switch (e.kind) {
      case 'damage': {
        const dmg = hitDamage(content, state, ghost, target, e.amount).amount;
        const already = focus.get(target.id) ?? 0;
        v += Math.min(dmg, Math.max(0, target.hp - already));
        if (difficulty !== 'easy' && dmg + already >= target.hp) v += 25 + (target.isHero ? 25 : 0);
        if (difficulty === 'hard' && already > 0) v += 6;
        break;
      }
      case 'dot':
        v += e.amount * e.turns * 0.8;
        break;
      case 'heal': {
        const missing = target.maxHp - target.hp;
        v += missing < 4 ? -5 : Math.min(e.amount, missing) * 1.2;
        break;
      }
      case 'shield':
        v += danger(content, state, u.side, target.pos) > 0 ? e.amount * 0.8 : 1;
        break;
      case 'stun':
        v += hasStatus(target, 'stun') ? 0 : 14 * e.turns;
        break;
      case 'root':
      case 'slow':
        v += 6 * e.turns;
        break;
      case 'haste':
        v += 4;
        break;
      case 'taunt': {
        const near = activeUnits(state, other(u.side)).filter((x) => distance(x.pos, from) <= 3).length;
        v += near * 9 - 4;
        break;
      }
      case 'cleanse':
        v += target.statuses.some((s) => s.kind === 'dot') ? 10 : -3;
        break;
      case 'knockback':
        v += 4;
        break;
    }
  }
  // Translation rule: enemies favour the unit holding the most threat within reach.
  if (ab.target === 'enemy' && difficulty !== 'easy') v += target.threat * 0.15;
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
  const goals = state.supply.filter((s) => s.capturable && s.owner !== side);

  for (const u of mine) {
    const t = template(content, u);
    const reach = reachable(state, u, moveAllowance(u, t.move));
    const caution = CAUTION[difficulty] * (u.hp < u.maxHp * 0.4 || t.role !== 'tank' ? 1.5 : 0.6);
    let best: Plan = { dest: u.pos, score: -Infinity };
    for (const node of reach.values()) {
      const h = node.hex;
      const hk = key(h);
      if (claimed.has(hk)) continue;
      let base = -danger(content, state, side, h) * caution;
      const terr = terrainAt(state, h);
      if (terr) base += TERRAIN[terr].defence * 20;
      const nearest = foes.reduce((m, f) => Math.min(m, distance(f.pos, h)), 99);
      const { range } = bestDamage(content, u);
      base -= Math.abs(nearest - Math.max(1, range)) * 4;
      for (const g of goals) base += distance(g.pos, h) === 0 ? 60 : -distance(g.pos, h) * 1.5;
      if (!inSupply({ ...state, units: state.units.map((x) => (x.id === u.id ? { ...x, pos: h } : x)) }, { ...u, pos: h })) base -= 8;
      base += rng.next() * NOISE[difficulty];

      const options: Plan[] = [{ dest: h, score: base }];
      for (const ab of t.abilities) {
        if ((u.cooldowns[ab.id] ?? 0) > 0) continue;
        const targets = ab.target === 'self' ? [u] : ab.target === 'ally' ? activeUnits(state, side) : foes;
        for (const target of targets) {
          const tpos = target.id === u.id ? h : target.pos;
          if (distance(h, tpos) > ab.range) continue;
          const v = abilityValue(content, state, u, h, ab, target, difficulty, focus);
          options.push({ dest: h, abilityId: ab.id, targetId: target.id, score: base + v });
        }
      }
      for (const p of options) if (p.score > best.score) best = p;
    }
    if (difficulty === 'easy' && rng.next() < 0.15) best = { ...best, abilityId: undefined, targetId: undefined };
    claimed.add(key(best.dest));
    const order: Order = { unitId: u.id, path: pathTo(reach, best.dest) };
    if (best.abilityId) {
      order.abilityId = best.abilityId;
      order.targetId = best.targetId;
      const ab = findAbility(content, u, best.abilityId);
      const target = foes.find((f) => f.id === best.targetId);
      if (ab && target) {
        const dmg = ab.effects.reduce((s, e) => s + (e.kind === 'damage' ? hitDamage(content, state, { ...u, pos: best.dest }, target, e.amount).amount : 0), 0);
        focus.set(target.id, (focus.get(target.id) ?? 0) + dmg);
      }
    }
    orders.push(order);
  }
  return orders;
}
