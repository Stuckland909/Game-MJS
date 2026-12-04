/** Axial hex coordinates, pointy-top layout. Data files use odd-r offset [col, row]. */
export interface Hex {
  q: number;
  r: number;
}

export type HexKey = string;

export const key = (h: Hex): HexKey => `${h.q},${h.r}`;

export function fromKey(k: HexKey): Hex {
  const [q, r] = k.split(',').map(Number);
  return { q: q ?? 0, r: r ?? 0 };
}

export const eq = (a: Hex, b: Hex): boolean => a.q === b.q && a.r === b.r;

const DIRS: readonly Hex[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function neighbours(h: Hex): Hex[] {
  return DIRS.map((d) => ({ q: h.q + d.q, r: h.r + d.r }));
}

export function distance(a: Hex, b: Hex): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export function offsetToAxial(col: number, row: number): Hex {
  return { q: col - (row - (row & 1)) / 2, r: row };
}

export function axialToOffset(h: Hex): [number, number] {
  return [h.q + (h.r - (h.r & 1)) / 2, h.r];
}

/** Direction step from a toward b, used for knockback. */
export function stepAway(from: Hex, target: Hex): Hex {
  let best = target;
  let bestD = -1;
  for (const n of neighbours(target)) {
    const d = distance(n, from);
    if (d > bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

/** Pixel centre for a pointy-top hex of the given size (centre to corner). */
export function toPixel(h: Hex, size: number): { x: number; y: number } {
  return {
    x: size * Math.sqrt(3) * (h.q + h.r / 2),
    y: size * 1.5 * h.r,
  };
}
