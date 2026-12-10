import type { Role, Terrain } from '../core/types';

/**
 * The painted art: mounts, battlefields, enemies and the commander's own hands.
 * Every picture is a file in this repository, built into the game and cached for offline play.
 * Nothing is fetched from anywhere else.
 */
const FILES = import.meta.glob('../art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The address of a picture by its short name, such as `mount-draco`. */
export function artUrl(name: string): string | undefined {
  return FILES[`../art/${name}.webp`];
}

export const hasMountArt = (id: string): boolean => artUrl(`mount-${id}`) !== undefined;

const MOUNT_ALT: Record<string, string> = {
  'saltmarsh-pony': 'A shaggy pony standing in a salt marsh at sunrise, one saddlebag at its side.',
  'hill-mule': 'A laden mule climbing a mountain trail in evening light.',
  'courier-strider': 'A long-legged running bird at full sprint on a road, a pennant streaming from its saddle.',
  olophant: 'A tusked war beast as tall as the gatehouse beside it, a war tower on its back, under a red sunset.',
  'momma-bear': 'A great she-bear, saddled, on a rock in a moonlit pine forest.',
  draco: 'A young fire drake on a black crag, wings half spread, above rivers of lava.',
  basilisk: 'An eight-legged basilisk among ruined columns and stone statues, its eyes glowing pale teal.',
  'valley-charger': 'A dapple-grey warhorse, saddled, on a ridge road above a river valley in morning light.',
  'greenwood-stag': 'A great stag with charms in its antlers, lightly saddled, in a misty birch forest.',
  'ridge-ram': 'A huge shaggy ram with brass-bound horns and stout saddlebags, on a cliff stair by a dwarf gate.',
  'lamp-lizard': 'A pale cave lizard as big as a horse with glowing amber eyes, saddled, among glowing fungi in a cavern.',
  'brass-strider': 'A brass walking machine shaped like an ox, with a teal core and three saddlebags, in a workshop yard at dusk.',
  'steppe-wolf': 'An enormous grey wolf, saddled, on a windswept steppe among standing stones.',
  'sky-ray': 'A manta-shaped creature with star-flecked indigo skin, saddled, hovering above a meadow at night.',
  'ember-runner': 'A lean wingless bronze drake, saddled, running across black volcanic sand at dusk.',
};

/** A mount's painting as an image tag, or nothing when the mount has none. `alt` text is fixed here, never taken from data. */
export function mountPicture(id: string, cls = ''): string {
  const url = artUrl(`mount-${id}`);
  if (!url) return '';
  return `<img class="mount-art ${cls}" src="${url}" alt="${MOUNT_ALT[id] ?? ''}" width="1200" height="800" loading="lazy" decoding="async">`;
}

export interface FoeArt {
  url: string;
  /** Height as a share of the standard figure. A crouched wolf stands lower than a soldier. */
  size: number;
  /** How far above the ground the figure sits, as a share of the scene height. A diving hawk is off the ground. */
  lift: number;
}

const FIGURES: Record<string, { file: string; size?: number; lift?: number }> = {
  shieldman: { file: 'shieldman' },
  guard: { file: 'shieldman' },
  marauder: { file: 'marauder' },
  brigand: { file: 'brigand' },
  // The outrider is painted in the saddle, so horse and rider share the height and the figure stands taller.
  outrider: { file: 'outrider', size: 1.3 },
  // The two volunteers of the drill yard are recruits with practice weapons, not soldiers of the Company.
  'sparring-partner': { file: 'sparring-partner', size: 0.97 },
  'risen-soldier': { file: 'risen-soldier' },
  crossbowman: { file: 'crossbowman' },
  archer: { file: 'crossbowman' },
  slinger: { file: 'slinger', size: 0.97 },
  'sparring-slinger': { file: 'sparring-slinger', size: 0.95 },
  'war-shaman': { file: 'shaman' },
  medic: { file: 'shaman' },
  'wizard-apprentice': { file: 'shaman' },
  warlord: { file: 'warlord', size: 1.14 },
  'raider-captain': { file: 'raider-captain', size: 1.08 },
  'grey-wolf': { file: 'wolf', size: 0.56 },
  'dire-wolf': { file: 'wolf', size: 0.68 },
  'spite-hound': { file: 'wolf', size: 0.5 },
  warhound: { file: 'wolf', size: 0.52 },
  'gloom-hound': { file: 'wolf', size: 0.58 },
  'brand-hound': { file: 'wolf', size: 0.54 },
  'clockwork-hound': { file: 'wolf', size: 0.52 },
  'forest-bear': { file: 'bear', size: 1.15 },
  'tusked-boar': { file: 'boar', size: 0.7 },
  'great-elk': { file: 'elk', size: 1.05 },
  'sky-hawk': { file: 'hawk', size: 0.5, lift: 0.22 },
  'storm-eagle': { file: 'hawk', size: 0.6, lift: 0.2 },
  'sabre-cat': { file: 'cat', size: 0.6 },
  'star-lynx': { file: 'lynx', size: 0.5 },
  'young-drake': { file: 'drake', size: 0.8 },
  'ember-drakeling': { file: 'drake', size: 0.45 },
  'ridge-wolf': { file: 'wolf', size: 0.55 },
  'dusk-bat': { file: 'hawk', size: 0.34, lift: 0.26 },
  'ember-imp': { file: 'imp', size: 0.7, lift: 0.08 },
  'cinder-imp': { file: 'imp', size: 0.7, lift: 0.08 },
  'ash-fiend': { file: 'imp', size: 0.85, lift: 0.06 },
  'leech-wraith': { file: 'wraith', size: 0.95, lift: 0.05 },
  'whisper-shade': { file: 'wraith', size: 0.95, lift: 0.05 },
  'hollow-warden': { file: 'hollow-warden', size: 1.08 },
  'pit-warden': { file: 'pit-warden', size: 1.08 },
  'vault-warden': { file: 'vault-warden', size: 1.18 },
  'cellar-king': { file: 'cellar-king', size: 1.16 },
  'hollow-king': { file: 'hollow-king', size: 1.2 },
};

const BY_ROLE: Record<Role, string> = { tank: 'shieldman', healer: 'shaman', damage: 'marauder' };

/** The painted figure for an enemy: by its kind where one is painted, else by its role. */
export function foeArt(kind: string, role: Role, boss: boolean): FoeArt | undefined {
  const fig = FIGURES[kind] ?? (boss ? { file: 'warlord', size: 1.12 } : { file: BY_ROLE[role] });
  const url = artUrl(`foe-${fig.file}`);
  return url ? { url, size: fig.size ?? 1, lift: fig.lift ?? 0 } : undefined;
}

/** What each place painting shows, for a reader who cannot see it. Fixed here, never taken from data. */
const PLACE_ALT: Record<string, string> = {
  tutorial: 'The drill yard in morning light: chalk lines on packed earth, straw practice dummies, archery butts and a long barracks.',
  'm1-laying-plans': "The Greywater ford at dawn: a shallow crossing, a moored barge and a raiders' camp on the far bank.",
  'm2-attack-by-stratagem': 'The old stone beacon at Saltmarsh, its fire lit, above tidal pools and plank causeways at sunset.',
  'm3-weak-points-and-strong': 'The Long Hedge crossing farmland like a wall, staked along its length, thin at one end.',
  'm4-manoeuvring': 'Signal Hill, bare and grassy, with a signal mast on top and a wide river valley below.',
  'm5-terrain': 'The Narrows, a rocky pass between cliffs with a barricade across the road and dust rising beyond.',
  'm6-the-use-of-spies': 'The Whispering Court, a ruined stone court in a fen at night, lit by torches and lanterns.',
  'm7-the-nine-situations': 'Greywater Mouth, a spit of shingle between the river and the sea, with campfires on every hill inland.',
  'm8-waging-war': 'The Tithe Road in late summer, with a line of heavy pay-wagons drawn up behind a toll barrier.',
  'm9-tactical-dispositions': 'Stonewatch, an old hill fort with one good wall left, above a steep slope at dusk.',
  'm10-energy': 'The Mill Race dammed with timber, the mill wheel still, deep water above and a dry bed below.',
  'm11-variation-of-tactics': 'Five Roads: a squat toll fort above a crossroads, and a small courier post on the far side.',
  'm12-the-army-on-the-march': 'Reedmere: a causeway through reed beds, with a flock of birds rising from one thicket.',
  'm13-the-attack-by-fire': 'The Counting House, a great timber hall in a dry wood, with fire catching in the trees.',
  'drowned-cellars': 'The Drowned Cellars: brick vaults half under black water, with floating barrels and a single ripple.',
  'ashen-vault': 'The Ashen Vault: a great round iron door in a tunnel of grey rock, with pay chests beside it.',
  'hollow-crown': 'The Hollow Crown: a barrow mound with a stone doorway and pale light inside, in twilight fog.',
};

/** The painted place a battle is fought at: a campaign mission or a dungeon, by its id. Nothing where none is painted. */
export function placeArt(id: string): { url: string; alt: string } | undefined {
  const url = artUrl(`place-${id}`);
  return url ? { url, alt: PLACE_ALT[id] ?? '' } : undefined;
}

const FIELDS: Record<string, string> = { plain: 'plain', forest: 'forest', brush: 'brush', hill: 'hill', water: 'water', rock: 'rock' };

/** The painted field for the ground an enemy stands on. */
export function fieldArt(terrain: Terrain | undefined): { url: string | undefined; key: string } {
  const key = FIELDS[terrain ?? 'plain'] ?? 'plain';
  return { url: artUrl(`field-${key}`), key };
}

/** The commander's own hands, as painted for each way of fighting. */
export type HandStyle = 'sword' | 'staff' | 'fists' | 'daggers' | 'bow' | 'mace';

const CLASS_HANDS: Record<string, HandStyle> = { monk: 'fists', rogue: 'daggers', ranger: 'bow', cleric: 'mace', paladin: 'mace', priest: 'mace', druid: 'staff' };
const WEAPON_HANDS: Record<string, HandStyle> = { bow: 'bow', crossbow: 'bow', fists: 'fists', dagger: 'daggers', mace: 'mace', staff: 'staff', wand: 'staff' };

/** Which hands suit a commander: the class first, then the weapon carried, then whether the first attack is a spell. */
export function handStyle(h: { classId?: string | undefined; weapon?: string | undefined; caster: boolean }): HandStyle {
  return (h.classId ? CLASS_HANDS[h.classId] : undefined) ?? (h.weapon ? WEAPON_HANDS[h.weapon] : undefined) ?? (h.caster ? 'staff' : 'sword');
}

export const handsArt = (style: boolean | HandStyle): string | undefined => artUrl(`hands-${style === true ? 'staff' : style === false ? 'sword' : style}`);
export const titleArt = (): string | undefined => artUrl('title');

/** The field that suits a whole map: its commonest ground other than open plain, when there is enough of it. */
export function fieldFor(terrains: readonly (Terrain | undefined)[]): string {
  const counts = new Map<string, number>();
  for (const t of terrains) if (t && t !== 'plain') counts.set(t, (counts.get(t) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return top && terrains.length > 0 && top[1] / terrains.length >= 0.14 ? (FIELDS[top[0]] ?? 'plain') : 'plain';
}
