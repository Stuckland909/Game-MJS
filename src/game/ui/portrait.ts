import { artManifest, flags, gameData } from '../config';
import { seatAlias, type Calling } from '../core/calling';
import { levelOf, type Companion, type Sheet } from '../core/character';
import {
  chroniclerPicture,
  classPicture,
  companionPortrait,
  figurePicture,
  genderOf,
  gendersPainted,
  heroPortrait,
  paintedChoices,
  racePicture,
  shippedFiles,
  tierForLevel,
  TIER_IDS,
  type ChroniclerPose,
  type Gender,
  type PaintedChoice,
  type Portrait,
  type TierId,
  GENDERS,
} from '../core/portraits';
import { esc } from './text';

/**
 * The painted cast on screen. Every picture is found through the art manifest and drawn on a parchment card.
 * A stand-in is drawn as a sketch from the Chronicler's ledger. Where nothing is painted, or a file fails to
 * load, the card shows the class crest and the name instead. No picture is fetched from anywhere but this site.
 */
const FILES = import.meta.glob('../art/cast/**/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The address of a manifest file, such as `tiers/mark-t1.webp`. */
export function castUrl(file: string): string | undefined {
  return FILES[`../art/cast/${file}`];
}

/** Every painted file in the build, by its manifest path. For the test that the manifest and the files agree. */
export const castFiles = (): string[] => Object.keys(FILES).map((k) => k.replace('../art/cast/', '')).sort();

let override: boolean | undefined;
/** Painted art is behind a switch. `?art=on` and `?art=off` in the address override it for a visit. */
export function paintedOn(): boolean {
  if (override === undefined && typeof location !== 'undefined') {
    const q = new URLSearchParams(location.search).get('art');
    if (q === 'on' || q === 'off') override = q === 'on';
  }
  return override ?? flags.paintedCast;
}
/** For tests. */
export function setPainted(on: boolean | undefined): void {
  override = on;
}

interface Tint {
  ground: string;
  ink: string;
}
/** Class colours and glyphs for the crest card, as the art brief sets them for map tokens. */
const TINT: Record<string, Tint> = {
  wizard: { ground: '#1f3a6e', ink: '#e8d9b0' },
  spellcaster: { ground: '#6b3a78', ink: '#f0e2c4' },
  warrior: { ground: '#6f7f8c', ink: '#13202b' },
  priest: { ground: '#efe6cc', ink: '#8a6a1c' },
  'witch-doctor': { ground: '#4a5d2a', ink: '#e8e0b8' },
  warlock: { ground: '#241f1d', ink: '#e2702a' },
  titan: { ground: '#a85f2a', ink: '#1d130b' },
  warden: { ground: '#3b3f8f', ink: '#e4e4f4' },
  ranger: { ground: '#2f5d3a', ink: '#e8e0b8' },
  druid: { ground: '#8a4b2a', ink: '#f2e3c2' },
  rogue: { ground: '#3a3a40', ink: '#d0425c' },
  cleric: { ground: '#f4f1e6', ink: '#2a52a8' },
  paladin: { ground: '#9c1f2e', ink: '#f6e6c0' },
  monk: { ground: '#c08a2a', ink: '#22170a' },
};
const PLAIN: Tint = { ground: '#132a3e', ink: '#c9a227' };

const FLAME = 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7 1.5 1 2 2 2.5 3.5C12 8 12.5 5 12 2z';
const HEX = '12,2 20.7,7 20.7,17 12,22 3.3,17 3.3,7';
const star8 = (): string =>
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? 10 : 4.6;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    return `${(12 + r * Math.cos(a)).toFixed(1)},${(12 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

/** One simple glyph per class on a 24 by 24 grid. Original shapes. `currentColor` carries the ink. */
const GLYPH: Record<string, string> = {
  wizard: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="2.2"/>',
  spellcaster: '<path d="M6 3h12v2l-4.500 7 4.500 7v2H6v-2l4.500-7L6 5z"/>',
  warrior: '<path d="M11 2h2l.8 12H17v2h-3.500v5h-3v-5H7v-2h3.200z"/>',
  priest: '<circle cx="12" cy="12" r="4.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4M4.600 4.600l2.800 2.800M16.600 16.600l2.800 2.800M4.600 19.400l2.800-2.800M16.600 7.400l2.800-2.800" stroke="currentColor" stroke-width="2" fill="none"/>',
  'witch-doctor': '<path fill-rule="evenodd" d="M12 2c5 0 8 3 8 8 0 6-3.500 12-8 12S4 16 4 10c0-5 3-8 8-8zM8.500 9a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm7 0a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM9 16h6v1.500H9z"/>',
  warlock: `<path d="${FLAME}"/>`,
  titan: '<path d="M4 3h16v7h-6v12h-4V10H4z"/>',
  warden: `<polygon points="${HEX}" fill="none" stroke="currentColor" stroke-width="2.400"/>`,
  ranger: '<path d="M12 2l5 6h-3.500v9l2.500 5H8l2.500-5V8H7z"/>',
  druid: '<path d="M19 3C9 3 4 9 4 15c0 2 .6 3.600 1.600 5L4 22h3l1-1.300c1.500.8 3 1.300 4.500 1.300C18 22 21 15 19 3zM8.500 18c1.500-5 4-8 8-11-2 4-4.500 7.500-8 11z"/>',
  rogue: '<path d="M12 1.500l2.500 11h-5zM7 13h10v2h-3.500v6.500h-3V15H7z"/>',
  cleric: `<polygon points="${star8()}"/>`,
  paladin: `<polygon points="${HEX}" fill="none" stroke="currentColor" stroke-width="2"/><g transform="translate(5.400 5.800) scale(0.55)"><path d="${FLAME}"/></g>`,
  monk: '<circle cx="12" cy="12" r="7.500" fill="none" stroke="currentColor" stroke-width="3.200"/>',
};
const NO_GLYPH = '<polygon points="12,2 14.6,9 22,9.2 16.2,13.8 18.2,21 12,16.8 5.8,21 7.8,13.8 2,9.2 9.4,9"/>';

/** The crest card: the class colour, the class glyph and the name. The last step of every lookup. */
export function crestCard(name: string, classId: string | undefined, hidden = false): string {
  const t = (classId ? TINT[classId] : undefined) ?? PLAIN;
  const g = (classId ? GLYPH[classId] : undefined) ?? NO_GLYPH;
  return `<span class="crest-card"${hidden ? ' hidden' : ''} style="--crest-ground:${t.ground};--crest-ink:${t.ink}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${g}</svg><span>${esc(name)}</span></span>`;
}

export interface CardOptions {
  /** The name on the crest card, shown where nothing is painted or the file fails to load. */
  name: string;
  classId?: string | undefined;
  /** Extra class names for the figure, such as a size. */
  cls?: string;
  /** Text under the picture. Leave out for the manifest label. Pass an empty string for none. */
  caption?: string;
  /** Load at once. Everything else loads lazily, after the screen has painted. */
  eager?: boolean;
  /** Build the card from spans, for use inside a button. */
  inline?: boolean;
  /** Pass false to leave out the "Ledger sketch" line where the screen explains the sketch itself. */
  note?: boolean;
}

/**
 * One picture on a parchment card, with its width, height and alt text from the manifest.
 * Returns nothing while painted art is switched off, so a screen needs no check of its own.
 */
export function pictureCard(p: Portrait, o: CardOptions): string {
  if (!paintedOn()) return '';
  // Inside a button only phrasing content is allowed, so the card is built from spans there.
  const [fig, cap] = o.inline ? ['span', 'span'] : ['figure', 'figcaption'];
  const url = p.kind === 'art' ? castUrl(p.file) : undefined;
  if (p.kind !== 'art' || !url) return `<${fig} class="picture bare ${o.cls ?? ''}">${crestCard(o.name, o.classId)}</${fig}>`;
  const caption = o.caption ?? p.label;
  const note = p.sketch && o.note !== false ? '<span class="ledger">Sketch</span>' : '';
  return `<${fig} class="picture ${p.sketch ? 'sketch' : ''} ${o.cls ?? ''}">
    <img src="${url}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" ${o.eager ? 'fetchpriority="low"' : 'loading="lazy"'} decoding="async">
    ${crestCard(o.name, o.classId, true)}
    ${caption || note ? `<${cap} class="cap">${caption ? `<b>${esc(caption)}</b>` : ''}${note}</${cap}>` : ''}
  </${fig}>`;
}

/** A picture that failed to load gives way to the crest card beside it. Call once on the app root. */
export function installPictureFallback(root: HTMLElement): void {
  root.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const fig = img.closest('.picture, .mg-portrait, .mg-stage');
      if (!fig) return;
      img.hidden = true;
      fig.classList.add('bare', 'is-bare');
      fig.classList.remove('sketch');
      fig.querySelector('.crest-card')?.removeAttribute('hidden');
      fig.querySelector('.cap')?.remove();
    },
    true,
  );
}

type HeroLike = Pick<Sheet, 'name' | 'raceId' | 'classId' | 'specId' | 'xp' | 'look' | 'gender'>;
const who = (s: HeroLike) => ({ name: s.name, raceId: s.raceId, classId: s.classId, specId: s.specId, look: s.look, gender: s.gender });

/** The gender a people and class shows as: the one chosen, or the one of the figure picked, or the one first painted. */
export const shownGender = (w: { raceId?: string | undefined; classId?: string | undefined; look?: string | undefined; gender?: Gender | undefined }): Gender => genderOf(artManifest, w) ?? 'm';
/** True when the gender chosen has a painting of its own for this people and class. */
export const genderPainted = (raceId: string | undefined, classId: string | undefined, gender: Gender): boolean => gendersPainted(artManifest, raceId, classId).includes(gender);
/** The gender of one of the family, taken from their own painting: the figure their starter names. */
export const castGender = (c: Companion): Gender | undefined => (c.starter?.look ? artManifest.subjects[c.starter.look]?.gender : undefined);

/** The hero's picture at the tier their level has earned, or at a named tier. */
export function heroPicture(sheet: HeroLike, tier: TierId = tierForLevel(levelOf(sheet))): Portrait {
  return heroPortrait(artManifest, gameData.classes, who(sheet), tier);
}

/**
 * A companion's picture at the tier that matches the party's level.
 * A companion who chooses shows the figure picked for them, or the path's own look where the people and class have one.
 * Before that there is nothing to show but a crest card.
 */
export function companionPicture(c: Companion, name: string, level: number, calling?: Calling): Portrait {
  // One of the family keeps their own gender under any calling, unless the player chose another.
  const who = c.chooses ? { name, raceId: calling?.raceId, classId: calling?.classId, specId: calling?.specId, look: calling?.look, gender: calling?.gender ?? castGender(c), fights: seatAlias(gameData, c.templateId, calling) } : { name, raceId: c.raceId, classId: c.classId, specId: c.specId, gender: c.gender };
  return companionPortrait(artManifest, gameData.classes, who, tierForLevel(level));
}

/** True when the path this hero would take has a painting of its own for the people, class and gender. */
export function pathHasLook(sheet: HeroLike): boolean {
  const withPath = heroPicture(sheet, 't2');
  const without = heroPicture({ ...sheet, specId: undefined }, 't2');
  return withPath.kind === 'art' && without.kind === 'art' && withPath.subject !== without.subject;
}

/**
 * Where a path's own look stands for a people: 'none' when no people has that path painted,
 * 'other' when this people has none, or the gender painted when this people has it for one gender alone.
 */
export function pathPaintedFor(classId: string, specId: string, raceId: string): 'none' | 'other' | Gender {
  const all = Object.values(artManifest.subjects).filter((x) => x.path && !x.reserved && x.class === classId && x.spec === specId);
  if (!all.length) return 'none';
  return all.find((x) => x.race === raceId)?.gender ?? 'other';
}

/** Every painted figure a player may pick to be, and one of them at a tier. */
export const figures = (): PaintedChoice[] => paintedChoices(artManifest).filter((f) => gameData.classes.some((c) => c.id === f.classId && c.available) && gameData.races.some((r) => r.id === f.raceId));
export const figureTile = (look: string, tier: TierId = 't1'): Portrait => figurePicture(artManifest, look, tier);

export const classTile = (classId: string, tier: TierId = 't2'): Portrait => classPicture(artManifest, gameData.classes, classId, tier);
export const raceTile = (raceId: string): Portrait => racePicture(artManifest, raceId);

/** The Chronicler's picture as an image tag, or nothing while painted art is off. */
export function chroniclerImg(pose: ChroniclerPose, cls = ''): string {
  if (!paintedOn()) return '';
  const p = chroniclerPicture(artManifest, pose);
  const url = castUrl(p.file);
  if (!url) return '';
  return `<img class="chron-art chron-${pose} ${cls}" src="${url}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">`;
}

/** The people character select opens on. */
const OPENING_PEOPLE = 'human';

/**
 * Warms the offline cache after the first paint: the hero's three tiles, the companions' tiles,
 * the Chronicler files and the race tiles, and the figures on offer while anyone has yet to choose. The service worker keeps each as it loads.
 * Does nothing on a connection that asks to save data, and never holds up play.
 */
export function warmCast(hero: HeroLike | undefined, companions: { c: Companion; name: string; calling?: Calling | undefined }[]): void {
  if (!paintedOn() || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const files = new Set<string>();
  const add = (p: Portrait): void => {
    if (p.kind !== 'art') return;
    files.add(p.file);
    // The small copy is what a chip or a card draws.
    if (p.thumb) files.add(p.thumb.file);
  };
  if (hero) {
    for (const t of TIER_IDS) add(heroPicture(hero, t));
    for (const { c, name, calling } of companions) add(companionPicture(c, name, levelOf(hero), calling));
  }
  // Someone has yet to choose: the first look of every figure on offer, so the choosing screens work with the network off.
  if (!hero || companions.some(({ c, calling }) => c.chooses && !calling)) {
    // One figure a class is shown there: the first painted.
    const seen = new Set<string>();
    for (const f of figures()) {
      if (seen.has(f.classId)) continue;
      seen.add(f.classId);
      add(figureTile(f.look, 't1'));
      // Character select opens on a Human, and its class faces show the chosen people in each class.
      for (const gender of GENDERS) add(heroPicture({ name: '', raceId: OPENING_PEOPLE, classId: f.classId, specId: undefined, xp: 0, look: f.raceId === OPENING_PEOPLE ? f.look : undefined, gender }, 't1'));
    }
  }
  for (const pose of ['figure', 'head-wry', 'head-stern', 'props'] as const) files.add(chroniclerPicture(artManifest, pose).file);
  for (const id of Object.keys(artManifest.races)) add(raceTile(id));
  const urls = [...files].map(castUrl).filter((u): u is string => u !== undefined);
  const go = (): void => {
    for (const u of urls) void fetch(u).catch(() => undefined);
  };
  // On a first visit the worker is ready a moment before it takes control of the page. A fetch made in between would miss it.
  void navigator.serviceWorker.ready
    .then(() => {
      if (navigator.serviceWorker.controller) go();
      else navigator.serviceWorker.addEventListener('controllerchange', go, { once: true });
    })
    .catch(() => undefined);
}

/** Every file the manifest names that the build does not hold. Empty when all is well. */
export const missingCastFiles = (): string[] => shippedFiles(artManifest).filter((f) => !castUrl(f));
