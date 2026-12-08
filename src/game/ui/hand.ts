import { gameData } from '../config';
import { esc } from './text';

/**
 * What a commander holds, drawn small beside the portrait.
 * A painting has its weapon painted in and cannot change. These drawings follow the gear on the sheet.
 * Every drawing is built in, so nothing is fetched and no painting is spent.
 */

const INK = '#2a2118';
const STEEL = '#c3c9cd';
const WOOD = '#9a6a3a';
const HIDE = '#6b4a33';
const BRASS = '#d4a84b';
const TEAL = '#3f8f86';

// Each weapon is drawn upright in a 48 by 48 box, then leant over as one group.
const LEAN = 'rotate(38 24 24)';

const WEAPON: Record<string, { art: string; lean?: boolean; scale?: number }> = {
  sword: {
    lean: true,
    art: `<path d="M21.6 30V10L24 4.500 26.400 10v20z" fill="${STEEL}"/><path d="M24 10v18" stroke-width="1"/><rect x="16" y="30" width="16" height="3" rx="1" fill="${BRASS}"/><rect x="22.500" y="33" width="3" height="7" fill="${HIDE}"/><circle cx="24" cy="42" r="2.200" fill="${BRASS}"/>`,
  },
  greatsword: {
    lean: true,
    art: `<path d="M20.400 30V7L24 0.500 27.600 7v23z" fill="${STEEL}"/><path d="M24 7v21" stroke-width="1"/><path d="M12.500 29.500h23l-1.500 3.500h-20z" fill="${BRASS}"/><rect x="22.300" y="33" width="3.400" height="10.500" fill="${HIDE}"/><path d="M22.300 36.500h3.400M22.300 40h3.400" stroke-width="1"/><circle cx="24" cy="45.500" r="2.300" fill="${BRASS}"/>`,
  },
  dagger: {
    lean: true,
    art: `<path d="M21.800 28V16L24 9l2.200 7v12z" fill="${STEEL}"/><path d="M24 16v10" stroke-width="1"/><rect x="18.500" y="28" width="11" height="2.800" rx="1" fill="${BRASS}"/><rect x="22.500" y="30.800" width="3" height="6.500" fill="${HIDE}"/><circle cx="24" cy="39" r="1.900" fill="${BRASS}"/>`,
  },
  mace: {
    lean: true,
    art: `<rect x="22.600" y="17" width="2.800" height="25" fill="${WOOD}"/><path d="M24 2.500l2.200 3.200h-4.400zM34.500 12l-3.200 2.200V9.800zM13.500 12l3.200 2.200V9.800z" fill="${STEEL}"/><circle cx="24" cy="12" r="7" fill="${STEEL}"/><circle cx="24" cy="12" r="2" fill="${BRASS}"/><rect x="21.600" y="41" width="4.800" height="3.200" rx="1" fill="${BRASS}"/>`,
  },
  'great-mace': {
    lean: true,
    scale: 0.92,
    art: `<rect x="22.300" y="19" width="3.400" height="26" fill="${WOOD}"/><path d="M24 0.500l2.600 3.800h-5.200zM36.500 12l-3.800 2.600V9.400zM11.500 12l3.800 2.600V9.400zM32.800 3.200l-1 4.500-3.500-3.500zM15.200 3.200l1 4.500 3.500-3.500z" fill="${STEEL}"/><circle cx="24" cy="12" r="8.800" fill="${STEEL}"/><circle cx="24" cy="12" r="2.600" fill="${BRASS}"/><path d="M22.300 24h3.400M22.300 40h3.400" stroke-width="1"/>`,
  },
  axe: {
    lean: true,
    art: `<rect x="22.600" y="5" width="2.800" height="39" rx="1" fill="${WOOD}"/><path d="M25.400 8.500c7.600-1 12.100 3 12.100 9s-4.500 9.500-12.100 8.500c2.600-4.500 2.600-13 0-17.500z" fill="${STEEL}"/><path d="M33.500 11.500c1.600 3.500 1.600 8 0 11.500" stroke-width="1"/>`,
  },
  greataxe: {
    lean: true,
    scale: 0.84,
    art: `<rect x="22.300" y="2" width="3.400" height="44" rx="1" fill="${WOOD}"/><path d="M25.700 6.500c8.300-1.200 13.300 3.300 13.300 10s-5 11.200-13.300 10c3-5 3-15 0-20z" fill="${STEEL}"/><path d="M22.300 6.500C14 5.300 9 9.800 9 16.500s5 11.200 13.300 10c-3-5-3-15 0-20z" fill="${STEEL}"/><path d="M22.300 32h3.400M22.300 41h3.400" stroke-width="1"/>`,
  },
  hammer: {
    lean: true,
    scale: 0.9,
    art: `<rect x="22.400" y="14" width="3.200" height="32" rx="1" fill="${WOOD}"/><rect x="12.500" y="3.500" width="23" height="11.500" rx="1.600" fill="${STEEL}"/><path d="M17 3.500v11.500M31 3.500v11.500" stroke-width="1"/><path d="M22.400 34h3.200M22.400 42h3.200" stroke-width="1"/>`,
  },
  club: {
    lean: true,
    art: `<path d="M21.800 45l.700-24c-2.500-5.500-2.800-15 1.500-18 4.300 3 4 12.500 1.500 18l.700 24z" fill="${WOOD}"/><circle cx="24" cy="9" r="1.200" fill="${BRASS}"/><circle cx="22.300" cy="14" r="1.200" fill="${BRASS}"/><circle cx="25.700" cy="14" r="1.200" fill="${BRASS}"/><path d="M22.200 36h3.600M22 40.500h4" stroke-width="1"/>`,
  },
  staff: {
    lean: true,
    art: `<rect x="22.800" y="11" width="2.400" height="35" rx="1" fill="${WOOD}"/><path d="M19.500 13c-1.500-4 .500-8.500 4.500-8.500s6 4.500 4.500 8.500z" fill="${BRASS}"/><circle cx="24" cy="7.500" r="3.400" fill="${TEAL}"/><path d="M22.800 30h2.400" stroke-width="1"/>`,
  },
  wand: {
    lean: true,
    art: `<path d="M23 40V17h2v23z" fill="${WOOD}"/><rect x="22.300" y="33" width="3.400" height="8" rx="1.200" fill="${HIDE}"/><path d="M24 5l1.700 4.300L30 11l-4.300 1.700L24 17l-1.700-4.300L18 11l4.300-1.700z" fill="${BRASS}"/><path d="M32 4.500v3M30.500 6h3M15 15.500v2.600M13.700 16.800h2.600" stroke-width="1.200"/>`,
  },
  bow: {
    lean: true,
    art: `<path d="M18 4v40" stroke-width="1"/><path d="M18 4c15 8 15 32 0 40" fill="none" stroke="${INK}" stroke-width="5"/><path d="M18 4c15 8 15 32 0 40" fill="none" stroke="${WOOD}" stroke-width="2.400"/><rect x="26.500" y="20.500" width="4.600" height="7" rx="1" fill="${HIDE}"/><path d="M10 24h30" stroke-width="1.400"/><path d="M43.500 24l-5-2.600v5.200z" fill="${STEEL}"/><path d="M10 24l-3-2.600M10 24l-3 2.600" stroke-width="1.200"/>`,
  },
  crossbow: {
    lean: true,
    art: `<rect x="22.300" y="9" width="3.400" height="35" rx="1.200" fill="${WOOD}"/><path d="M7 19c6-9 28-9 34 0" fill="none" stroke="${INK}" stroke-width="5.200"/><path d="M7 19c6-9 28-9 34 0" fill="none" stroke="${STEEL}" stroke-width="2.600"/><path d="M7 19l17 8 17-8" fill="none" stroke-width="1"/><path d="M24 3v22" stroke-width="1.400"/><path d="M24 1l2.400 4.800h-4.800z" fill="${STEEL}"/><path d="M25.700 33h3v4h-3" fill="none" stroke-width="1.200"/>`,
  },
  fists: {
    art: `<path d="M13 22c0-4 2.500-6 6-6h12c4 0 6.500 2.500 6.500 6v9c0 6-4 9.500-10 9.500h-5c-6 0-9.500-3.500-9.500-9.500z" fill="#e8d9b8"/><path d="M19.500 16v9M25 16v9M30.500 16v9" stroke-width="1.200"/><path d="M13 27c-3.500 0-5 2.500-4.500 5.500.500 3 3 4.500 6.500 3.500" fill="#e8d9b8"/><path d="M15 33.500h21M16 37h18" stroke-width="1" stroke="${HIDE}"/>`,
  },
};

const OFFHAND: Record<string, string> = {
  'small-shield': `<circle cx="24" cy="24" r="14" fill="${WOOD}"/><circle cx="24" cy="24" r="14" fill="none" stroke="${BRASS}" stroke-width="3"/><circle cx="24" cy="24" r="15.500" fill="none"/><circle cx="24" cy="24" r="5" fill="${STEEL}"/><path d="M24 12.500v6M24 29.500v6M12.500 24h6M29.500 24h6" stroke-width="1"/>`,
  shield: `<path d="M9 8h30v13c0 10.500-6.500 17-15 21-8.500-4-15-10.500-15-21z" fill="${TEAL}"/><path d="M24 8v34M9.500 20h29" stroke="${BRASS}" stroke-width="3.400"/><path d="M9 8h30v13c0 10.500-6.500 17-15 21-8.500-4-15-10.500-15-21z" fill="none"/>`,
  'large-shield': `<path d="M10 4h28v31c0 5-7 8.500-14 10-7-1.500-14-5-14-10z" fill="${TEAL}"/><path d="M10 13h28M10 31h28" stroke="${BRASS}" stroke-width="3"/><path d="M10 4h28v31c0 5-7 8.500-14 10-7-1.500-14-5-14-10z" fill="none"/><circle cx="24" cy="22" r="4.600" fill="${STEEL}"/><circle cx="14" cy="8.500" r="1" fill="${BRASS}"/><circle cx="34" cy="8.500" r="1" fill="${BRASS}"/>`,
  tome: `<path d="M12 8h22a3 3 0 013 3v29H15a3 3 0 01-3-3z" fill="${HIDE}"/><path d="M15 40a3 3 0 010-6h22" fill="#f4ead5"/><path d="M37 34v6" /><path d="M24.500 14l5 6.500-5 6.500-5-6.500z" fill="${BRASS}"/><path d="M12 14h3M12 28h3" stroke="${BRASS}" stroke-width="2"/>`,
};

const names = (): Map<string, string> => new Map([...gameData.gear.weapons, ...gameData.gear.offhands].map((g) => [g.id, g.name]));

/** The words for what is held: "Axe and shield", "Two-handed axe", "Hammer, in both hands". */
export function inHandWords(weapon: string, offhand: string): string {
  const n = names();
  const w = gameData.gear.weapons.find((x) => x.id === weapon);
  const main = n.get(weapon) ?? weapon;
  if (w?.hands === 2) return /two-handed/i.test(main) ? main : `${main}, in both hands`;
  if (offhand === 'none' || !n.has(offhand)) return main;
  const second = (n.get(offhand) ?? offhand).toLowerCase();
  return offhand === weapon ? `${main} in each hand` : `${main} and ${second}`;
}

function tile(body: string, lean: boolean, flip = false, scale = 1): string {
  const shrink = scale === 1 ? '' : ` translate(24 24) scale(${scale}) translate(-24 -24)`;
  const turn = lean ? ` transform="${flip ? 'translate(48 0) scale(-1 1) ' : ''}${LEAN}${shrink}"` : '';
  return `<svg class="mg-inhand-tile" aria-hidden="true" width="48" height="48" viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round" fill="none"${turn}>${body}</g></svg>`;
}

/**
 * The drawings for a loadout: the weapon, then whatever the other hand carries.
 * A gear id the game does not know draws nothing, so a hand-edited save cannot put markup here.
 */
export function inHandTiles(weapon: string, offhand: string): string {
  const w = WEAPON[weapon];
  const second = WEAPON[offhand];
  const main = w ? tile(w.art, !!w.lean, false, w.scale) : '';
  const two = gameData.gear.weapons.find((x) => x.id === weapon)?.hands === 2;
  // A second weapon leans the other way, so the pair cross like a pair and not a copy.
  const off = two ? '' : OFFHAND[offhand] ? tile(OFFHAND[offhand], false) : second ? tile(second.art, !!second.lean, true, second.scale) : '';
  return main + off;
}

/** The "in hand" block: the drawings and the words. With `compact` only the drawings show, and the words are read out. */
export function inHand(weapon: string, offhand: string, o: { compact?: boolean } = {}): string {
  const tiles = inHandTiles(weapon, offhand);
  if (!tiles) return '';
  const words = inHandWords(weapon, offhand);
  if (o.compact) return `<span class="mg-inhand mg-inhand--compact" role="img" aria-label="In hand: ${esc(words)}" title="In hand: ${esc(words)}">${tiles}</span>`;
  return `<div class="mg-inhand"><span class="mg-inhand-tiles">${tiles}</span><span class="mg-inhand-words"><span class="mg-inhand-label">In hand</span><span class="mg-inhand-name">${esc(words)}</span></span></div>`;
}
