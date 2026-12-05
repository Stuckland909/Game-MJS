/** Crest glyphs, drawn on a 24 by 24 grid. Original shapes, no external art. */
const GLYPHS: Record<string, string> = {
  star: '<polygon points="12,2 14.6,9 22,9.2 16.2,13.8 18.2,21 12,16.8 5.8,21 7.8,13.8 2,9.2 9.4,9"/>',
  tower: '<path d="M7 21V10H5V3h3v3h2.5V3h3v3H16V3h3v7h-2v11z"/>',
  wing: '<path d="M2 15c7 0 12-4 14-12 5 6 5 13 0 17-5 2-10 0-14-5z"/>',
  flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7 1.5 1 2 2 2.5 3.5C12 8 12.5 5 12 2z"/>',
  anvil: '<path d="M3 6h13v3h5c-1 3-3 4.5-6 4.5V17h3v3H6v-3h3v-3.5C6 13 3.5 10.5 3 6z"/>',
  eye: '<path fill-rule="evenodd" d="M1.5 12C4.5 7 8.5 5 12 5s7.500 2 10.5 7c-3 5-7 7-10.500 7S4.500 17 1.500 12zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z"/>',
};

export const CREST_IDS = Object.keys(GLYPHS);

/** A crest glyph placed with its top-left at x, y and scaled to size. */
export function crestGlyph(id: string, x: number, y: number, size: number, fill: string): string {
  const g = GLYPHS[id] ?? GLYPHS.star ?? '';
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 24).toFixed(3)})" fill="${fill}" pointer-events="none">${g}</g>`;
}

/** The commander's badge: a hexagon in the banner colour carrying the crest. */
export function badge(colourHex: string, crestId: string, cls = 'crest'): string {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 92,28 92,72 50,96 8,72 8,28" fill="#132a3e" stroke="${colourHex}" stroke-width="4"/>${crestGlyph(crestId, 24, 24, 52, colourHex)}</svg>`;
}
