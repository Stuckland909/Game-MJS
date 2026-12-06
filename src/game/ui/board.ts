import { seesUnit } from '../core/board';
import { template, type Content } from '../core/game';
import { key, offsetToAxial, toPixel, type Hex } from '../core/hex';
import type { GameState, Order, Shape, Terrain, Unit } from '../core/types';
import { crestGlyph } from './crest';
import { esc, grid } from './text';

export const HEX_SIZE = 26; // centre to corner; width = 45 px at scale 1

/** Each ground as a lit tile: a lighter top edge falling to a darker foot. */
const TERRAIN_TONES: Record<Terrain, [string, string]> = {
  plain: ['#2f5f6e', '#1b3d52'],
  forest: ['#2a6a4c', '#143a2c'],
  hill: ['#7a6a44', '#453c2a'],
  brush: ['#4c7450', '#28463a'],
  water: ['#2a5f9e', '#12305a'],
  rock: ['#5a606b', '#30343c'],
};
const TERRAIN_DEFS = (Object.entries(TERRAIN_TONES) as [Terrain, [string, string]][])
  .map(([t, [top, foot]]) => `<linearGradient id="hx-${t}" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient>`)
  .join('');

export interface BoardView {
  visible: Set<string>;
  selectedId?: string;
  reach?: Set<string>;
  targets?: Set<string>;
  threat?: Set<string>;
  orders: Map<string, Order>;
  banner: string;
  /** Crest carried by every unit in the player's party. */
  crest?: string;
  showThreat: boolean;
  /** Units on the player's side that another player commands. They are drawn in a quieter colour, with no crest. */
  allies?: Set<string>;
}

function corners(cx: number, cy: number, size: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function shapePath(shape: Shape, cx: number, cy: number, r: number): string {
  switch (shape) {
    case 'circle':
      return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
    case 'square':
      return `<rect x="${cx - r * 0.88}" y="${cy - r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" rx="3"/>`;
    case 'triangle':
      return `<polygon points="${cx},${cy - r * 1.05} ${cx + r},${cy + r * 0.8} ${cx - r},${cy + r * 0.8}"/>`;
    case 'diamond':
      return `<polygon points="${cx},${cy - r * 1.1} ${cx + r},${cy} ${cx},${cy + r * 1.1} ${cx - r},${cy}"/>`;
    case 'hexagon':
      return `<polygon points="${corners(cx, cy, r * 1.02)}"/>`;
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 1.15 : r * 0.5;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}"/>`;
    }
  }
}

function terrainMark(t: Terrain, x: number, y: number): string {
  switch (t) {
    case 'forest':
      return `<g fill="#2f7a55" opacity="0.9"><polygon points="${x - 8},${y + 6} ${x - 3},${y - 6} ${x + 2},${y + 6}"/><polygon points="${x},${y + 8} ${x + 5},${y - 4} ${x + 10},${y + 8}"/></g>`;
    case 'hill':
      return `<path d="M${x - 12},${y + 7} Q${x - 4},${y - 9} ${x + 2},${y + 2} Q${x + 7},${y - 5} ${x + 12},${y + 7}" fill="none" stroke="#b8a777" stroke-width="2"/>`;
    case 'brush':
      return `<g stroke="#6fae7d" stroke-width="2" stroke-linecap="round"><line x1="${x - 7}" y1="${y + 6}" x2="${x - 9}" y2="${y - 3}"/><line x1="${x - 2}" y1="${y + 6}" x2="${x - 1}" y2="${y - 6}"/><line x1="${x + 4}" y1="${y + 6}" x2="${x + 7}" y2="${y - 3}"/></g>`;
    case 'water':
      return `<path d="M${x - 11},${y} q5,-5 10,0 t10,0" fill="none" stroke="#5f9fd4" stroke-width="2"/><path d="M${x - 9},${y + 7} q5,-5 10,0 t10,0" fill="none" stroke="#5f9fd4" stroke-width="2" opacity="0.7"/>`;
    case 'rock':
      return `<polygon points="${x - 10},${y + 8} ${x - 4},${y - 8} ${x + 3},${y - 2} ${x + 10},${y + 8}" fill="#6b717b"/>`;
    default:
      return '';
  }
}

function unitSvg(content: Content, u: Unit, x: number, y: number, view: BoardView, ghost = false): string {
  const t = template(content, u);
  const isPlayer = u.side === 'player';
  const ally = isPlayer && view.allies?.has(u.id) === true;
  const fill = ally ? '#8ea3b8' : isPlayer ? view.banner : '#b23a30';
  const stroke = isPlayer ? '#f4ead5' : '#ffd2cc';
  const dash = isPlayer ? '' : ' stroke-dasharray="4 2"';
  const r = 13;
  const hpFrac = Math.max(0, u.hp / u.maxHp);
  const selected = view.selectedId === u.id;
  const status = u.statuses
    .filter((s) => s.kind !== 'braced')
    .slice(0, isPlayer ? 3 : 4)
    .map((s, i) => `<circle cx="${x - 14 + i * 7}" cy="${y - 18}" r="3" fill="${s.kind === 'dot' ? '#e07a3a' : s.kind === 'shield' ? '#5fd4c4' : '#d4a84b'}"/>`)
    .join('');
  const label = `${u.side === 'enemy' ? 'Enemy ' : ally ? 'Ally ' : ''}${u.name}, ${u.hp} of ${u.maxHp} HP, ${grid(u.pos)}`;
  const dim = !ghost && (u.statuses.some((s) => s.kind === 'stealth') || (u.decoy && isPlayer));
  return `<g class="unit" data-unit="${esc(u.id)}" ${ghost ? 'opacity="0.45" pointer-events="none"' : dim ? 'style="opacity:0.6"' : ''} role="img" aria-label="${esc(label)}">
    ${selected ? `<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#5fd4c4" stroke-width="3"/>` : ''}
    ${u.isHero ? `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#d4a84b" stroke-width="2"/>` : ''}
    <g fill="${fill}" stroke="${stroke}" stroke-width="2"${dash}>${shapePath(t.shape, x, y, r)}</g>
    <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="${isPlayer ? '#0d1b2a' : '#fff'}" font-family="system-ui" pointer-events="none">${esc(t.id === 'medic' ? '+' : u.name.charAt(0))}</text>
    ${ghost ? '' : `<rect x="${x - 14}" y="${y + 15}" width="28" height="4" fill="#1a1a1a"/><rect x="${x - 14}" y="${y + 15}" width="${(28 * hpFrac).toFixed(1)}" height="4" fill="${isPlayer ? '#5fd4c4' : '#ff7a6b'}"/>`}
    ${ghost ? '' : status}
    ${!ghost && isPlayer && !ally && view.crest ? `<rect x="${x + 8}" y="${y - 23}" width="13" height="13" rx="2" fill="#0d1b2a" stroke="${view.banner}" stroke-width="1" pointer-events="none"/>${crestGlyph(view.crest, x + 9.5, y - 21.5, 10, view.banner)}` : ''}
  </g>`;
}

export function renderBoard(content: Content, state: GameState, view: BoardView): string {
  const cells = Object.entries(state.map.terrain);
  const pts = cells.map(([k]) => {
    const [q, r] = k.split(',').map(Number);
    return toPixel({ q: q ?? 0, r: r ?? 0 }, HEX_SIZE);
  });
  const minX = Math.min(...pts.map((p) => p.x)) - HEX_SIZE - 16;
  const maxX = Math.max(...pts.map((p) => p.x)) + HEX_SIZE;
  const minY = Math.min(...pts.map((p) => p.y)) - HEX_SIZE - 16;
  const maxY = Math.max(...pts.map((p) => p.y)) + HEX_SIZE;
  const w = maxX - minX;
  const h = maxY - minY;

  const hexes: string[] = [];
  const marks: string[] = [];
  const wildAt = new Map((state.wild ?? []).filter((w) => !w.tamedBy).map((w) => [`${w.pos.q},${w.pos.r}`, content.templates[w.templateId]?.name ?? 'beast']));
  for (const [k, t] of cells) {
    const [q, r] = k.split(',').map(Number);
    const hex: Hex = { q: q ?? 0, r: r ?? 0 };
    const { x, y } = toPixel(hex, HEX_SIZE);
    const seen = view.visible.has(k);
    let overlay = '';
    if (view.reach?.has(k)) overlay = `<polygon points="${corners(x, y, HEX_SIZE - 3)}" fill="rgba(95,212,196,0.28)" stroke="#5fd4c4" stroke-width="1.5" pointer-events="none"/>`;
    else if (view.showThreat && view.threat?.has(k) && seen) overlay = `<polygon points="${corners(x, y, HEX_SIZE - 2)}" fill="rgba(220,60,50,0.28)" pointer-events="none"/>`;
    hexes.push(
      `<g data-hex="${k}" class="hex" role="button" aria-label="${esc(`${grid(hex)} ${t}${wildAt.has(k) ? `, wild ${wildAt.get(k)}` : ''}`)}"><polygon points="${corners(x, y, HEX_SIZE - 0.5)}" fill="url(#hx-${t})" stroke="#0a1420" stroke-width="1.5"/><polygon points="${corners(x, y, HEX_SIZE - 3)}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="1" pointer-events="none"/>${terrainMark(t, x, y)}${seen ? '' : `<polygon points="${corners(x, y, HEX_SIZE - 0.5)}" fill="rgba(5,10,18,0.55)" pointer-events="none"/>`}${overlay}</g>`,
    );
  }
  for (const s of state.supply) {
    const { x, y } = toPixel(s.pos, HEX_SIZE);
    const col = s.owner === 'player' ? view.banner : '#b23a30';
    marks.push(`<g pointer-events="none"><line x1="${x + 10}" y1="${y - 18}" x2="${x + 10}" y2="${y + 4}" stroke="#d4a84b" stroke-width="2"/><polygon points="${x + 10},${y - 18} ${x + 22},${y - 14} ${x + 10},${y - 10}" fill="${col}" stroke="#f4ead5" stroke-width="1"/></g>`);
  }

  // Edge labels so the turn report's grid references (A1, B4...) can be found.
  const labels: string[] = [];
  for (let c = 0; c < state.map.cols; c++) {
    const p = toPixel(offsetToAxial(c, 0), HEX_SIZE);
    labels.push(`<text x="${p.x}" y="${p.y - HEX_SIZE - 3}" text-anchor="middle" font-size="13" font-weight="700" fill="#c4d3de" font-family="Courier New, monospace" pointer-events="none">${String.fromCharCode(65 + c)}</text>`);
  }
  for (let r = 0; r < state.map.rows; r++) {
    const p = toPixel(offsetToAxial(0, r), HEX_SIZE);
    labels.push(`<text x="${p.x - HEX_SIZE - 4}" y="${p.y + 5}" text-anchor="end" font-size="13" font-weight="700" fill="#c4d3de" font-family="Courier New, monospace" pointer-events="none">${r + 1}</text>`);
  }

  // A wild beast waits where it stands: a paw print in a ring, until someone tames it.
  for (const w of state.wild ?? []) {
    if (w.tamedBy) continue;
    const { x, y } = toPixel(w.pos, HEX_SIZE);
    const toes = [-7, -2.5, 2.5, 7].map((dx, i) => `<circle cx="${x + dx}" cy="${y - (i === 0 || i === 3 ? 3 : 7)}" r="2.4"/>`).join('');
    marks.push(
      `<g pointer-events="none" class="wild-mark"><circle cx="${x}" cy="${y}" r="15" fill="rgba(13,27,42,0.55)" stroke="#8fd18a" stroke-width="2" stroke-dasharray="4 3"/><g fill="#8fd18a"><ellipse cx="${x}" cy="${y + 4}" rx="5.5" ry="4.5"/>${toes}</g></g>`,
    );
  }

  for (const portal of state.portals) {
    for (const end of [portal.a, portal.b]) {
      const { x, y } = toPixel(end, HEX_SIZE);
      marks.push(`<g pointer-events="none"><ellipse cx="${x}" cy="${y}" rx="15" ry="19" fill="none" stroke="#b58cff" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="8" ry="12" fill="rgba(181,140,255,0.25)"/></g>`);
    }
  }

  const orderMarks: string[] = [];
  for (const o of view.orders.values()) {
    const u = state.units.find((x) => x.id === o.unitId);
    if (!u) continue;
    const pts2 = [u.pos, ...o.path].map((p) => toPixel(p, HEX_SIZE));
    if (o.path.length > 0) {
      orderMarks.push(`<polyline points="${pts2.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="#d4a84b" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round" pointer-events="none"/>`);
      const end = o.path[o.path.length - 1];
      if (end) {
        const p = toPixel(end, HEX_SIZE);
        orderMarks.push(unitSvg(content, { ...u, pos: end }, p.x, p.y, view, true));
      }
    }
    if (o.targetHex) {
      const from = pts2[pts2.length - 1];
      const to = toPixel(o.targetHex, HEX_SIZE);
      if (from) orderMarks.push(`<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#d4a84b" stroke-width="2.5" stroke-dasharray="2 4" pointer-events="none"/><circle cx="${to.x}" cy="${to.y}" r="9" fill="none" stroke="#d4a84b" stroke-width="3" pointer-events="none"/>`);
    }
    if (o.targetId && o.targetId !== u.id) {
      const target = state.units.find((x) => x.id === o.targetId);
      const from = pts2[pts2.length - 1];
      if (target && from && (target.side === 'player' || view.visible.has(key(target.pos)))) {
        const to = toPixel(target.pos, HEX_SIZE);
        const colour = target.side === u.side ? '#5fd4c4' : '#ff7a6b';
        orderMarks.push(`<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${colour}" stroke-width="2.5" marker-end="url(#arrow-${target.side === u.side ? 'ally' : 'foe'})" pointer-events="none"/>`);
      }
    }
  }

  const units = state.units
    .filter((u) => u.state === 'active' && seesUnit(state, 'player', view.visible, u))
    .map((u) => {
      const { x, y } = toPixel(u.pos, HEX_SIZE);
      const ring = view.targets?.has(u.id) ? `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${u.side === 'enemy' ? '#ff7a6b' : '#5fd4c4'}" stroke-width="3" stroke-dasharray="5 3" pointer-events="none"/>` : '';
      return ring + unitSvg(content, u, x, y, view);
    });

  return `<svg class="board" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" width="${w.toFixed(0)}" style="width:100%;min-width:${w.toFixed(0)}px;max-width:${(w * 1.9).toFixed(0)}px" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Battle map">
    <defs>
      ${TERRAIN_DEFS}
      <marker id="arrow-foe" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#ff7a6b"/></marker>
      <marker id="arrow-ally" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#5fd4c4"/></marker>
    </defs>
    ${hexes.join('')}${labels.join('')}${marks.join('')}${orderMarks.join('')}${units.join('')}
  </svg>`;
}
