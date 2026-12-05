import { distance, key, neighbours, type Hex } from './hex';
import { TERRAIN, type GameState, type Side, type Terrain, type Unit } from './types';

export function terrainAt(state: GameState, h: Hex): Terrain | undefined {
  return state.map.terrain[key(h)];
}

export function onMap(state: GameState, h: Hex): boolean {
  return terrainAt(state, h) !== undefined;
}

export function passable(state: GameState, h: Hex): boolean {
  const t = terrainAt(state, h);
  return t !== undefined && TERRAIN[t].passable;
}

export const isActive = (u: Unit): boolean => u.state === 'active';

export function activeUnits(state: GameState, side?: Side): Unit[] {
  return state.units.filter((u) => isActive(u) && (side === undefined || u.side === side));
}

export function unitAt(state: GameState, h: Hex): Unit | undefined {
  return state.units.find((u) => isActive(u) && u.pos.q === h.q && u.pos.r === h.r);
}

export function getUnit(state: GameState, id: string): Unit | undefined {
  return state.units.find((u) => u.id === id);
}

export const other = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

/** A hex next to an active enemy of `side` is in that enemy's zone of control. */
export function inEnemyZone(state: GameState, h: Hex, side: Side): boolean {
  return state.units.some((u) => isActive(u) && u.side !== side && distance(u.pos, h) === 1);
}

export function hasStatus(u: Unit, kind: Unit['statuses'][number]['kind']): boolean {
  return u.statuses.some((s) => s.kind === kind && s.turns > 0);
}

export function moveAllowance(u: Unit, base: number): number {
  if (hasStatus(u, 'root') || hasStatus(u, 'stun')) return 0;
  let m = base;
  if (hasStatus(u, 'haste')) m += 1;
  if (hasStatus(u, 'slow')) m -= 1;
  return Math.max(0, m);
}

export interface ReachNode {
  hex: Hex;
  cost: number;
  prev: string | null;
  /** False for hexes a glider may cross but not stop on, such as water. */
  land: boolean;
}

/**
 * Hexes the unit can reach this turn, ignoring other units' planned moves.
 * Movement stops on entering an enemy zone of control. Occupied hexes block.
 * A gliding unit pays 1 per hex, ignores zones of control and may cross water.
 */
export function reachable(state: GameState, u: Unit, allowance: number): Map<string, ReachNode> {
  const start = key(u.pos);
  const gliding = hasStatus(u, 'glide');
  const out = new Map<string, ReachNode>();
  out.set(start, { hex: u.pos, cost: 0, prev: null, land: true });
  const frontier: { hex: Hex; cost: number }[] = [{ hex: u.pos, cost: 0 }];
  while (frontier.length > 0) {
    frontier.sort((a, b) => a.cost - b.cost || a.hex.r - b.hex.r || a.hex.q - b.hex.q);
    const cur = frontier.shift();
    if (!cur) break;
    const curKey = key(cur.hex);
    if (curKey !== start && !gliding && inEnemyZone(state, cur.hex, u.side)) continue;
    for (const n of neighbours(cur.hex)) {
      const t = terrainAt(state, n);
      if (t === undefined) continue;
      const land = TERRAIN[t].passable;
      if (!land && !(gliding && t === 'water')) continue;
      const occupant = unitAt(state, n);
      if (occupant && occupant.id !== u.id) continue;
      const cost = cur.cost + (gliding ? 1 : TERRAIN[t].cost);
      if (cost > allowance) continue;
      const nk = key(n);
      const seen = out.get(nk);
      if (seen && seen.cost <= cost) continue;
      out.set(nk, { hex: n, cost, prev: curKey, land });
      frontier.push({ hex: n, cost });
    }
  }
  return out;
}

export function pathTo(reach: Map<string, ReachNode>, dest: Hex): Hex[] {
  const path: Hex[] = [];
  let k: string | null = key(dest);
  while (k) {
    const node = reach.get(k);
    if (!node) return [];
    if (node.prev === null) break;
    path.unshift(node.hex);
    k = node.prev;
  }
  return path;
}

/** Hexes a side can see. Units in concealing terrain are seen only from an adjacent hex. */
export function visibleHexes(state: GameState, side: Side, visionOf: (u: Unit) => number): Set<string> {
  const seen = new Set<string>();
  const mine = activeUnits(state, side);
  for (const k of Object.keys(state.map.terrain)) {
    const [q, r] = k.split(',').map(Number);
    const h = { q: q ?? 0, r: r ?? 0 };
    const t = state.map.terrain[k];
    const conceals = t !== undefined && TERRAIN[t].conceals;
    for (const u of mine) {
      const d = distance(u.pos, h);
      if (d <= (conceals ? 1 : visionOf(u))) {
        seen.add(k);
        break;
      }
    }
  }
  return seen;
}

export function enemiesAdjacent(state: GameState, h: Hex, side: Side): number {
  return state.units.filter((u) => isActive(u) && u.side !== side && distance(u.pos, h) === 1).length;
}

/** Supply: a path to a friendly source that avoids enemy units and hexes covered by two or more enemies. */
export function inSupply(state: GameState, u: Unit): boolean {
  const sources = state.supply.filter((s) => s.owner === u.side).map((s) => key(s.pos));
  if (sources.length === 0) return false;
  const targets = new Set(sources);
  const startKey = key(u.pos);
  if (targets.has(startKey)) return true;
  const seen = new Set<string>([startKey]);
  const queue: Hex[] = [u.pos];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur) break;
    for (const n of neighbours(cur)) {
      const nk = key(n);
      if (seen.has(nk) || !passable(state, n)) continue;
      seen.add(nk);
      const occ = unitAt(state, n);
      if (occ && occ.side !== u.side) continue;
      if (targets.has(nk)) return true;
      if (enemiesAdjacent(state, n, u.side) >= 2) continue;
      queue.push(n);
    }
  }
  return false;
}

/** Surrounded: three or more enemies adjacent, or two with no free neighbouring hex to retreat to. */
export function surrounded(state: GameState, u: Unit): boolean {
  let enemies = 0;
  let free = 0;
  for (const n of neighbours(u.pos)) {
    const occ = unitAt(state, n);
    if (occ && occ.side !== u.side) enemies++;
    else if (!occ && passable(state, n) && !inEnemyZone(state, n, u.side)) free++;
  }
  return enemies >= 3 || (enemies >= 2 && free === 0);
}

/** Can `side` see this unit? Own units always. Enemies need a seen hex, and stealth hides beyond one hex. */
export function seesUnit(state: GameState, side: Side, visible: Set<string>, u: Unit): boolean {
  if (u.side === side) return true;
  if (!visible.has(key(u.pos))) return false;
  if (!hasStatus(u, 'stealth')) return true;
  return state.units.some((m) => isActive(m) && m.side === side && distance(m.pos, u.pos) <= 1);
}
