import type { Portrait } from '../core/portraits';
import { castUrl, crestCard, paintedOn } from './portrait';
import { esc } from './text';

/**
 * The parts the redesigned screens share: icons, the role mark, cropped portraits and the dock.
 * The classes come from ui-kit.css and all start with mg-. See docs/UI-BRIEF.md.
 */

const STROKE: Record<string, string> = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  eye: '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tick: '<path d="M5 12.500l4.500 4.500L19 7"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  star: '<path d="M12 3l2.700 5.600 6.100.800-4.500 4.300 1.100 6.100L12 17l-5.400 2.800 1.100-6.100L3.200 9.400l6.100-.800L12 3z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.600-3.400 3.200-5.500 6.500-5.500s5.900 2.100 6.500 5.500"/><path d="M16 4.600a3.200 3.200 0 010 6.300M17.600 14.700c2.100.700 3.500 2.500 3.900 5.300"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="1.600"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  cup: '<path d="M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 20h8"/>',
  glass: '<path d="M7 4h10M7 20h10M8 4c0 4 8 4 8 8s-8 4-8 8M16 4c0 4-8 4-8 8s8 4 8 8"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3.200 8.300-7 10-3.800-1.700-7-5-7-10V6l7-3z"/>',
  sheet: '<path d="M4 5h16v14H4z"/><circle cx="9" cy="10" r="2"/><path d="M6 16c.500-1.900 1.600-2.800 3-2.800s2.500.900 3 2.800M14.500 9h3M14.500 13h3"/>',
  swords: '<path d="M5 4l9 9M14 13l-2.500 2.500M19 4l-9 9M10 13l2.500 2.500M6.500 15.500l-2 2 2 2 2-2M17.500 15.500l2 2-2 2-2-2"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="1.600"/><path d="M11 18h2"/>',
  link: '<path d="M9.500 14.500l5-5"/><path d="M11 7l1.500-1.500a3.500 3.500 0 015 5L16 12"/><path d="M13 17l-1.500 1.500a3.500 3.500 0 01-5-5L8 12"/>',
  lock: '<path d="M6 11h12v9H6z"/><path d="M9 11V8a3 3 0 016 0v3"/>',
  letter: '<rect x="3" y="6" width="18" height="13" rx="1.600"/><path d="M3.500 7.500l8.500 6 8.500-6"/>',
};

/** A line icon. Decorative unless a label is given. */
export function icon(name: string, size = 24, label?: string): string {
  const body = STROKE[name] ?? '';
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg ${a11y} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${body}</svg>`;
}

/** The crest over the title: a brass hexagon with a star. */
export const titleCrest = (): string =>
  `<svg aria-hidden="true" width="40" height="40" viewBox="0 0 44 44"><path d="M22 3l16.500 9.500v19L22 41 5.500 31.500v-19z" fill="#0d1b2a" fill-opacity="0.72" stroke="#ecd08a" stroke-width="2" stroke-linejoin="round"/><path d="M22 12l3 6.300 6.800.900-5 4.800 1.200 6.800L22 27.600l-6 3.200 1.200-6.800-5-4.800 6.800-.900z" fill="#ecd08a"/></svg>`;

const ROLE_SHAPE: Record<string, string> = {
  tank: '<rect x="2.500" y="2.500" width="11" height="11" rx="1.500" fill="currentColor"/>',
  healer: '<path d="M6 1.500h4v4.500h4.500v4H10v4.500H6V10H1.500V6H6z" fill="currentColor"/>',
  damage: '<path d="M8 1l7 7-7 7-7-7z" fill="currentColor"/>',
};
const ROLE_WORD: Record<string, string> = { tank: 'Tank', healer: 'Healer', damage: 'Damage' };

/** A role, shown three ways at once: a shape, a colour and the word. */
export function roleMark(role: string): string {
  const r = ROLE_SHAPE[role] ? role : 'damage';
  return `<span class="mg-role mg-role--${r}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" style="flex:none">${ROLE_SHAPE[r]}</svg>${ROLE_WORD[r]}</span>`;
}

/** A role inside a dark pill, to sit over a picture. */
export const roleTag = (role: string): string => `<span class="mg-tag">${roleMark(role)}</span>`;

/** Every role a class offers, in one pill: each with its shape, colour and word, a slash between. One role looks as roleTag does. */
export function rolesTag(roles: readonly string[]): string {
  const list = roles.length ? roles : ['damage'];
  if (list.length === 1) return roleTag(list[0]!);
  const words = list.map((r) => ROLE_WORD[r] ?? ROLE_WORD.damage!);
  const label = `Roles: ${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
  const marks = list.map((r) => roleMark(r)).join('<span class="mg-roles-sep" aria-hidden="true">/</span>');
  return `<span class="mg-tag mg-tag--roles" role="img" aria-label="${esc(label)}"><span class="mg-roles" aria-hidden="true">${marks}</span></span>`;
}

export interface Frame {
  /** The frame's width and height in px. */
  w: number;
  h: number;
  /** How far the figure is enlarged past the size that fills the frame. */
  zoom?: number;
  /** Where the head sits, as a share of the frame's height. */
  head?: number;
  round?: boolean;
  /** The name for the crest card, shown where nothing is painted or the file fails to load. */
  name: string;
  classId?: string | undefined;
  /** Load at once. Everything else loads lazily. */
  eager?: boolean;
  /** The picture adds nothing a label beside it does not say: it takes an empty alt. */
  decorative?: boolean;
  cls?: string;
}

const DEFAULT_FOCUS: [number, number] = [0.5, 0.14];
const hold = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Where to draw a tile inside a frame so that the head lands at the asked height. The sums are from docs/UI-BRIEF.md. */
export function cropBox(tileW: number, tileH: number, focus: readonly [number, number], f: Pick<Frame, 'w' | 'h' | 'zoom' | 'head'>): { w: number; h: number; left: number; top: number } {
  const scale = Math.max(f.w / tileW, f.h / tileH) * (f.zoom ?? 1);
  const w = tileW * scale;
  const h = tileH * scale;
  const left = hold(f.w / 2 - focus[0] * w, f.w - w, 0);
  const top = hold((f.head ?? 0.38) * f.h - focus[1] * h, f.h - h, 0);
  const r = (n: number): number => Math.round(n * 10) / 10;
  return { w: r(w), h: r(h), left: r(left), top: r(top) };
}

/**
 * One painting cropped to a frame around the figure's head. A stand-in is drawn as a sketch.
 * Where nothing is painted, painted art is off or the file fails to load, the frame holds the class crest.
 */
export function portrait(p: Portrait, f: Frame): string {
  const cls = `mg-portrait${f.round ? ' mg-portrait--round' : ''}${p.kind === 'art' && p.sketch ? ' mg-portrait--sketch' : ''}${f.cls ? ` ${f.cls}` : ''}`;
  const size = `width:${f.w}px;height:${f.h}px`;
  const url = p.kind === 'art' && paintedOn() ? castUrl(p.file) : undefined;
  if (p.kind !== 'art' || !url) return `<span class="${cls} is-bare" style="${size}">${crestCard(f.name, f.classId)}</span>`;
  const box = cropBox(p.w, p.h, p.focus ?? DEFAULT_FOCUS, f);
  // A frame that draws the figure small takes the small copy, where the tile has one.
  const small = p.thumb && box.h <= p.thumb.h * 1.2 ? castUrl(p.thumb.file) : undefined;
  return `<span class="${cls}" style="${size}"><img src="${small ?? url}" alt="${f.decorative ? '' : esc(p.alt)}" width="${Math.round(box.w)}" height="${Math.round(box.h)}" style="width:${box.w}px;height:${box.h}px;left:${box.left}px;top:${box.top}px" ${f.eager ? '' : 'loading="lazy" '}decoding="async">${crestCard(f.name, f.classId, true)}</span>`;
}

/** The bar fixed to the foot of a screen. It holds the one main button, always in the same place. */
export const dock = (inner: string): string => `<div class="mg-dock">${inner}</div>`;

/** A button with a second line under its name. */
export function bigButton(action: string, title: string, sub: string, o: { primary?: boolean; attrs?: string; disabled?: boolean; fit?: boolean } = {}): string {
  return `<button class="mg-btn${o.primary === false ? '' : ' mg-btn--primary'}${o.fit ? ' mg-btn--fit' : ''}" data-action="${esc(action)}"${o.attrs ? ` ${o.attrs}` : ''}${o.disabled ? ' disabled' : ''}><span>${esc(title)}${sub ? `<span class="mg-btn-sub">${esc(sub)}</span>` : ''}</span></button>`;
}

/** A tile on the home screen: an icon, a name and one line. */
export function tile(action: string, iconName: string, title: string, sub = '', o: { disabled?: boolean; attrs?: string } = {}): string {
  return `<button class="mg-tile${sub ? '' : ' mg-tile--icon'}" data-action="${esc(action)}"${o.attrs ? ` ${o.attrs}` : ''}${o.disabled ? ' disabled' : ''}><span class="mg-tile-icon">${icon(iconName, sub ? 24 : 26)}</span><span class="mg-tile-title">${esc(title)}</span>${sub ? `<span class="mg-tile-sub">${esc(sub)}</span>` : ''}</button>`;
}

/** A row that leads somewhere: an icon, a name and one line. */
export function row(action: string, iconName: string, title: string, sub: string, o: { disabled?: boolean; attrs?: string; cls?: string; end?: string } = {}): string {
  return `<button class="mg-row${o.cls ? ` ${o.cls}` : ''}" data-action="${esc(action)}"${o.attrs ? ` ${o.attrs}` : ''}${o.disabled ? ' disabled' : ''}><span class="mg-row-icon">${icon(iconName, 28)}</span><span class="mg-row-main"><span class="mg-row-title">${esc(title)}</span>${sub ? `<span class="mg-row-sub">${esc(sub)}</span>` : ''}</span>${o.end ?? ''}</button>`;
}
