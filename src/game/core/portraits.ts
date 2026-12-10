import { z } from 'zod';

/**
 * The painted cast: which picture shows a hero, a companion, a race or the Chronicler.
 * Pure rules over the art manifest. No screen holds a file path of its own.
 * The manifest is a content file like any other: checked against this schema on load.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(30);
const shipped = z.string().regex(/^(tiers|thumbs|races|chronicler)\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/).max(60);
const sheetFile = z.string().regex(/^sheets\/[a-z0-9]+(-[a-z0-9]+)*\.jpg$/).max(60);
const px = z.number().int().min(16).max(4096);

/** Every shipped image stays under 200 KB. The schema refuses a heavier record. */
const imageSchema = z.object({
  file: shipped,
  w: px,
  h: px,
  kb: z.number().int().min(1).max(199),
  alt: z.string().min(10).max(240),
});
export type ArtImage = z.infer<typeof imageSchema>;

const tierId = z.enum(['t1', 't2', 't3']);
export type TierId = z.infer<typeof tierId>;
export const TIER_IDS: readonly TierId[] = ['t1', 't2', 't3'];

/** The painting shows a man or a woman. For the Forgeborn, constructs, m is the broad frame and f the slim one. */
const genderId = z.enum(['m', 'f']);
export type Gender = z.infer<typeof genderId>;
export const GENDERS: readonly Gender[] = ['f', 'm'];

/**
 * The side a figure is seen from. Every painting has the front. The others are painted later, one file each,
 * named after the front with the view at the end: human-wizard-t2-right.webp. A left that is not painted is the right, mirrored.
 */
const viewId = z.enum(['front', 'right', 'back', 'left']);
export type ViewId = z.infer<typeof viewId>;
export const VIEW_IDS: readonly ViewId[] = ['front', 'right', 'back', 'left'];
const turnSchema = z.object({ file: shipped, w: px, h: px, kb: z.number().int().min(1).max(199), focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional() });
export type ArtTurn = z.infer<typeof turnSchema>;

const share = z.number().min(0).max(1);
const tileSchema = imageSchema.extend({
  tier: tierId,
  label: z.string().min(2).max(40),
  /** The centre of the figure's head, as a share of the tile's width and height. A frame smaller than the tile is cropped around it. */
  focus: z.tuple([share, share]).optional(),
  /** A small copy of a tall tile, for a frame that draws the figure small. */
  thumb: z.object({ file: shipped, w: px, h: px, kb: z.number().int().min(1).max(199) }).optional(),
  /** The same figure from the other sides, where they are painted. */
  views: z.object({ right: turnSchema.optional(), back: turnSchema.optional(), left: turnSchema.optional() }).optional(),
});
export type ArtTile = z.infer<typeof tileSchema>;

const subjectSchema = z.object({
  character: z.string().min(1).max(30).nullable(),
  race: slug,
  class: slug,
  spec: slug.nullable(),
  gender: genderId,
  sheet: sheetFile,
  /** The painting belongs to the character named and stands for no one else. */
  reserved: z.boolean().optional(),
  /**
   * The painting is a path's own look of its people and class, and not a painting of the pairing.
   * Only a hero of that people, class, path and gender wears it. No picker offers it and it stands in for no one.
   */
  path: z.boolean().optional(),
  cuts: z.array(z.union([z.number(), z.record(z.string(), z.number())])).max(8).optional(),
  /** Levels 1, 10 and 20. A path's own look holds 10 and 20 alone, since a path is taken up at level 10. */
  tiers: z.array(tileSchema).min(2).max(3),
});
export type ArtSubject = z.infer<typeof subjectSchema>;

export const artManifestSchema = z
  .object({
    version: z.number().int().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    tiers: z.tuple([
      z.object({ id: z.literal('t1'), fromLevel: z.number().int() }),
      z.object({ id: z.literal('t2'), fromLevel: z.number().int() }),
      z.object({ id: z.literal('t3'), fromLevel: z.number().int() }),
    ]),
    sheets: z.record(slug, z.object({ file: sheetFile, w: px, h: px })),
    subjects: z.record(slug, subjectSchema),
    races: z.record(slug, imageSchema),
    lineups: z.record(
      slug,
      z.object({
        file: sheetFile,
        order: z.array(slug).max(20),
        cuts: z.array(z.number()).max(20).optional(),
        centres: z.array(z.number()).max(20).optional(),
        note: z.string().max(200).optional(),
      }),
    ),
    chronicler: z.object({
      figure: imageSchema,
      'head-wry': imageSchema,
      'head-stern': imageSchema,
      props: imageSchema,
      sheet: sheetFile,
    }),
  })
  .superRefine((m, ctx) => {
    for (const [id, s] of Object.entries(m.subjects)) {
      const want = s.path ? TIER_IDS.slice(1) : TIER_IDS;
      if (s.tiers.length !== want.length || s.tiers.some((t, i) => t.tier !== want[i])) ctx.addIssue({ code: 'custom', message: `Subject ${id} lists its tiers out of order, or not the ${want.length} it should` });
      if (s.path && (s.spec === null || s.reserved)) ctx.addIssue({ code: 'custom', message: `Subject ${id} is a path look, so it names a path and is kept for no one` });
    }
  });
export type ArtManifest = z.infer<typeof artManifestSchema>;

/** The look a hero wears at a level: the first below level 10, the second from 10 to 19, the third at 20. */
export function tierForLevel(level: number): TierId {
  if (level >= 20) return 't3';
  if (level >= 10) return 't2';
  return 't1';
}

/** Every shipped file the manifest names. */
export function shippedFiles(m: ArtManifest): string[] {
  const c = m.chronicler;
  return [
    ...Object.values(m.subjects).flatMap((s) => s.tiers.flatMap((t) => [t.file, ...(t.thumb ? [t.thumb.file] : []), ...Object.values(t.views ?? {}).map((v) => v.file)])),
    ...Object.values(m.races).map((r) => r.file),
    c.figure.file,
    c['head-wry'].file,
    c['head-stern'].file,
    c.props.file,
  ];
}

/** What the rules need to know about a class: its id and the ids of its specialisations. */
export interface ClassRef {
  id: string;
  specs?: readonly { id: string }[] | undefined;
}

export interface Who {
  /** The name shown beside the picture. */
  name: string;
  raceId?: string | undefined;
  classId?: string | undefined;
  specId?: string | undefined;
  /** The painted figure the player picked for this character. */
  look?: string | undefined;
  /** The gender chosen. It picks between the two paintings of a people and class, and changes nothing else. */
  gender?: Gender | undefined;
  /** The name a companion fights under, where it is not their own. */
  fights?: string | undefined;
}

/** A painted figure a player may pick: its key in the manifest, and the race and class it paints. */
export interface PaintedChoice {
  look: string;
  raceId: string;
  classId: string;
}

/**
 * Every figure a player may pick to be. Each has a painting at all three tiers, so whatever is picked has a picture.
 * A painting kept for one character alone is left out.
 */
export function paintedChoices(m: ArtManifest): PaintedChoice[] {
  return Object.entries(m.subjects)
    .filter(([, s]) => !s.reserved && !s.path)
    .map(([look, s]) => ({ look, raceId: s.race, classId: s.class }));
}

/**
 * How a picture was found.
 * 1 the same race, class and specialisation. 2 the same class and specialisation on another race.
 * 3 the same class. 4 the race alone. 5 nothing painted: a crest card.
 */
export type ArtStep = 1 | 2 | 3 | 4 | 5;

export type Portrait =
  | {
      kind: 'art';
      file: string;
      w: number;
      h: number;
      alt: string;
      /** The caption under the picture, such as "Arcane wizard". Empty for a race tile. */
      label: string;
      /** A stand-in. The screen shows it as a ledger sketch, never in full colour. */
      sketch: boolean;
      step: Exclude<ArtStep, 5>;
      /** The manifest subject the picture came from, when it is a tier tile. */
      subject?: string;
      /** The head point of a tier tile. See the manifest. */
      focus?: [number, number];
      /** The small copy of a tier tile, where there is one. */
      thumb?: { file: string; w: number; h: number };
      /** The figure from its other sides, where they are painted. */
      turn?: Partial<Record<Exclude<ViewId, 'front'>, { file: string; w: number; h: number; focus?: [number, number] }>>;
    }
  | { kind: 'crest'; step: 5 };

const CREST: Portrait = { kind: 'crest', step: 5 };

/**
 * Alt text for a picture of one character shown for another.
 * "Mark as a novice wizard in a navy robe" becomes "A novice wizard in a navy robe".
 */
function altFor(s: ArtSubject, t: ArtTile, name: string): string {
  if (!s.character || s.character === name) return t.alt;
  if (!t.alt.startsWith(`${s.character} `)) return t.alt;
  const rest = t.alt.slice(s.character.length + 1).replace(/^as /, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** What a frame needs to crop a tile: its head point and its small copy. */
const crop = (t: ArtTile): Pick<Extract<Portrait, { kind: 'art' }>, 'focus' | 'thumb' | 'turn'> => {
  const turn: NonNullable<Extract<Portrait, { kind: 'art' }>['turn']> = {};
  for (const side of ['right', 'back', 'left'] as const) {
    const v = t.views?.[side];
    if (v) turn[side] = { file: v.file, w: v.w, h: v.h, ...(v.focus ? { focus: v.focus } : {}) };
  }
  return {
    ...(t.focus ? { focus: t.focus } : {}),
    ...(t.thumb ? { thumb: { file: t.thumb.file, w: t.thumb.w, h: t.thumb.h } } : {}),
    ...(Object.keys(turn).length ? { turn } : {}),
  };
};

/** The sides a picture can be turned to, in the order a turn to the right meets them. A picture with the front alone has one. */
export function viewsOf(p: Portrait): ViewId[] {
  if (p.kind !== 'art' || !p.turn) return ['front'];
  const has = (v: ViewId): boolean => v === 'front' || !!p.turn?.[v] || (v === 'left' && !!p.turn?.right) || (v === 'right' && !!p.turn?.left);
  return VIEW_IDS.filter(has);
}

/** The file that shows a picture from one side. A side with no painting of its own is its opposite, mirrored. An unknown side is the front. */
export function viewFile(p: Portrait, view: ViewId): { file: string; w: number; h: number; focus?: [number, number]; mirrored: boolean } | undefined {
  if (p.kind !== 'art') return undefined;
  const front = { file: p.file, w: p.w, h: p.h, ...(p.focus ? { focus: p.focus } : {}), mirrored: false };
  if (view === 'front' || !viewsOf(p).includes(view)) return front;
  const own = p.turn?.[view];
  if (own) return { ...own, mirrored: false };
  const twin = view === 'left' ? p.turn?.right : view === 'right' ? p.turn?.left : undefined;
  return twin ? { ...twin, ...(twin.focus ? { focus: [1 - twin.focus[0], twin.focus[1]] as [number, number] } : {}), mirrored: true } : front;
}

/** The next side on a turn. `step` is 1 for a turn to the right and -1 for a turn to the left. */
export function turnView(p: Portrait, view: ViewId, step: 1 | -1): ViewId {
  const all = viewsOf(p);
  const at = Math.max(0, all.indexOf(view));
  return all[(at + step + all.length) % all.length]!;
}

/** A subject's tile at a tier. A path's look has none at level 1, and no screen asks for it: the nearest it holds stands in. */
const tileAt = (s: ArtSubject, tier: TierId): ArtTile => s.tiers.find((t) => t.tier === tier) ?? s.tiers[0]!;

function fromSubject(id: string, s: ArtSubject, tier: TierId, step: Exclude<ArtStep, 5>, name: string, sketch = step !== 1): Portrait {
  const t = tileAt(s, tier);
  return { kind: 'art', file: t.file, w: t.w, h: t.h, alt: altFor(s, t, name), label: titleCase(t.label), sketch, step, subject: id, ...crop(t) };
}

/** The second painting of a people and class carries its gender at the end of its key. The first keeps a key of its own. */
const isSecond = (id: string): boolean => /-(m|f)$/.test(id);

/** The paintings of one people and class that stand for anyone: the first painted, then the second. */
function paintingsOf(m: ArtManifest, raceId: string | undefined, classId: string | undefined): [string, ArtSubject][] {
  if (!raceId || !classId) return [];
  return Object.entries(m.subjects)
    .filter(([, s]) => !s.reserved && !s.path && s.race === raceId && s.class === classId)
    .sort(([a], [b]) => Number(isSecond(a)) - Number(isSecond(b)));
}

/** The gender of the first painting of a people and class. A save that names no gender takes this one. */
export function pairingGender(m: ArtManifest, raceId: string | undefined, classId: string | undefined): Gender | undefined {
  return paintingsOf(m, raceId, classId)[0]?.[1].gender;
}

/** The genders a people and class is painted in so far. */
export function gendersPainted(m: ArtManifest, raceId: string | undefined, classId: string | undefined): Gender[] {
  return [...new Set(paintingsOf(m, raceId, classId).map(([, s]) => s.gender))];
}

/** The gender a character shows as: the one chosen, or the one of the figure picked, or the one of the pairing's first painting. */
export function genderOf(m: ArtManifest, who: Pick<Who, 'raceId' | 'classId' | 'look' | 'gender'>): Gender | undefined {
  if (who.gender) return who.gender;
  const s = who.look ? m.subjects[who.look] : undefined;
  if (s && !s.reserved && s.race === who.raceId && s.class === who.classId) return s.gender;
  return pairingGender(m, who.raceId, who.classId);
}

function fromRace(m: ArtManifest, raceId: string | undefined): Portrait {
  const r = raceId ? m.races[raceId] : undefined;
  return r ? { kind: 'art', file: r.file, w: r.w, h: r.h, alt: r.alt, label: '', sketch: true, step: 4 } : CREST;
}

/**
 * A subject whose specialisation is a real one of its class, or none at all, paints the class.
 * A subject painted in a look of its own, one that is no specialisation of its class, paints only that character.
 */
function paintsClass(s: ArtSubject, classes: readonly ClassRef[]): boolean {
  if (s.spec === null) return true;
  return classes.find((c) => c.id === s.class)?.specs?.some((x) => x.id === s.spec) === true;
}

const SMALL_WORDS = new Set(['of', 'the', 'and', 'in', 'to', 'a', 'an', 'at', 'for', 'with', 'on']);
/**
 * A painting's title as it is shown: a capital letter at the start of each word. Matt's word of 9 December 2026.
 * A small joining word inside the title keeps its small letter: "Lord of Embers". No other letter changes.
 */
export const titleCase = (title: string): string =>
  title.replace(/[A-Za-z][A-Za-z']*/g, (word, at: number) => (at > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)));

/** Art painted with no specialisation counts for every specialisation of its class. A hero below level 10 has none yet. */
const specFits = (s: ArtSubject, specId: string | undefined): boolean => s.spec === null || specId === undefined || s.spec === specId;

/**
 * The path's own look: a painting of the hero's people, class, path and gender. Matt's word of 9 December 2026:
 * "only a hero of the people painted." It is the hero's own picture, in full colour. A hero with no path yet has none.
 * A path is declared at the start and taken up at level 10, so the look at level 1 is never a path's.
 */
function pathLook(m: ArtManifest, who: Who, tier: TierId): Portrait | undefined {
  if (!who.raceId || !who.classId || !who.specId || tier === 't1') return undefined;
  const wanted = genderOf(m, who);
  const hit = Object.entries(m.subjects).find(([, s]) => s.path && !s.reserved && s.race === who.raceId && s.class === who.classId && s.spec === who.specId && s.gender === wanted);
  return hit ? fromSubject(hit[0], hit[1], tier, 1, who.name, false) : undefined;
}

/** The paintings that stand for a pairing or a class: not one kept for a character, and not a path's own look. */
const standing = (m: ArtManifest, classes: readonly ClassRef[]): [string, ArtSubject][] => Object.entries(m.subjects).filter(([, s]) => !s.reserved && !s.path && paintsClass(s, classes));

function byClass(m: ArtManifest, pool: [string, ArtSubject][], who: Who, tier: TierId): Portrait | undefined {
  const ofClass = pool.filter(([, s]) => s.class === who.classId);
  // A painting of the same people and class is the character's own: the gender chosen, or else the other one.
  // It shows in full colour whatever the specialisation. Step 3 marks a specialisation the painting does not show.
  const ofRace = ofClass.filter(([, s]) => who.raceId !== undefined && s.race === who.raceId).sort(([a], [b]) => Number(isSecond(a)) - Number(isSecond(b)));
  const wanted = genderOf(m, who);
  const own = ofRace.find(([, s]) => s.gender === wanted) ?? ofRace[0];
  if (own) return fromSubject(own[0], own[1], tier, specFits(own[1], who.specId) ? 1 : 3, who.name, false);
  // On another people the class's own figure stands in: the one painted in the specialisation, or else the first painted.
  const standIn = ofClass.find(([, s]) => s.spec !== null && s.spec === who.specId) ?? ofClass[0];
  if (standIn) return fromSubject(standIn[0], standIn[1], tier, specFits(standIn[1], who.specId) ? 2 : 3, who.name);
  return undefined;
}

/**
 * A painting kept for one character is the picture of a commander who carries that name and is of the people,
 * class and gender painted. Matt's word of 10 December 2026: a saved commander named Matteus wears the Matteus painting.
 * It shows at every tier, before a path's own look. A commander of any other name, people or class never wears it.
 */
function keptLook(m: ArtManifest, who: Who, tier: TierId): Portrait | undefined {
  const name = who.name.trim().toLowerCase();
  if (!name || !who.raceId || !who.classId) return undefined;
  const wanted = genderOf(m, who);
  const hit = Object.entries(m.subjects).find(([, s]) => s.reserved && s.character?.toLowerCase() === name && s.race === who.raceId && s.class === who.classId && s.gender === wanted);
  return hit ? fromSubject(hit[0], hit[1], tier, 1, hit[1].character ?? who.name, false) : undefined;
}

/**
 * The hero's picture at a tier. Looks for the same race, class and specialisation, then the class and
 * specialisation on another race, then the class, then the race tile, then gives a crest card.
 * Anything past the first step is a stand-in and comes back marked as a sketch.
 */
export function heroPortrait(m: ArtManifest, classes: readonly ClassRef[], who: Who, tier: TierId): Portrait {
  const kept = keptLook(m, who, tier);
  if (kept) return kept;
  const path = pathLook(m, who, tier);
  if (path) return path;
  const picked = pickedLook(m, classes, who, tier);
  if (picked) return picked;
  return byClass(m, standing(m, classes), who, tier) ?? fromRace(m, who.raceId);
}

/**
 * The figure the player picked, while it still paints the character's race and class.
 * It shows in full colour. A painting of the character's own people and class is never a sketch.
 */
function pickedLook(m: ArtManifest, classes: readonly ClassRef[], who: Who, tier: TierId): Portrait | undefined {
  const s = who.look ? m.subjects[who.look] : undefined;
  if (!s || !who.look || s.reserved || s.path || s.class !== who.classId || s.race !== who.raceId) return undefined;
  // A gender chosen wins over the figure picked, once that gender has a painting.
  if (who.gender && s.gender !== who.gender && gendersPainted(m, who.raceId, who.classId).includes(who.gender)) return undefined;
  const fits = !paintsClass(s, classes) || specFits(s, who.specId);
  return fromSubject(who.look, s, tier, fits ? 1 : 3, who.name, false);
}

/**
 * A companion's picture at a tier.
 * A painting kept for one character shows for that character alone. A companion who chose wears the figure picked,
 * in full colour. A ready-made companion borrows the painting of its class as a ledger sketch.
 * A companion with no class yet, one who has still to choose, gets a crest card.
 */
export function companionPortrait(m: ArtManifest, classes: readonly ClassRef[], who: Who, tier: TierId): Portrait {
  const own = Object.entries(m.subjects).find(([, s]) => s.reserved && s.character === who.name);
  if (own) {
    const [id, s] = own;
    const differs =
      (who.classId !== undefined && who.classId !== s.class) ||
      (who.raceId !== undefined && who.raceId !== s.race) ||
      (who.specId !== undefined && s.spec !== null && paintsClass(s, classes) && who.specId !== s.spec);
    return fromSubject(id, s, tier, differs ? 3 : 1, who.name);
  }
  // A seat that fights under another name wears the painting kept for that name, while it is still that people and class.
  const kept = who.fights ? Object.entries(m.subjects).find(([, s]) => s.reserved && s.character === who.fights && s.class === who.classId && s.race === who.raceId) : undefined;
  if (kept) return fromSubject(kept[0], kept[1], tier, 1, who.fights ?? who.name);
  const path = pathLook(m, who, tier);
  if (path) return path;
  const picked = who.look ? m.subjects[who.look] : undefined;
  const other = who.gender && picked && picked.gender !== who.gender && gendersPainted(m, who.raceId, who.classId).includes(who.gender);
  if (picked && who.look && !other && !picked.reserved && !picked.path && picked.class === who.classId && picked.race === who.raceId) return fromSubject(who.look, picked, tier, 1, who.name);
  if (!who.classId) return fromRace(m, who.raceId);
  return byClass(m, standing(m, classes), who, tier) ?? fromRace(m, who.raceId);
}

/** A class as painted, for a picker: the figure the class was painted on, at a tier. Not a stand-in for anyone. */
export function classPicture(m: ArtManifest, classes: readonly ClassRef[], classId: string, tier: TierId): Portrait {
  const hit = standing(m, classes).find(([, s]) => s.class === classId);
  if (!hit) return CREST;
  return figurePicture(m, hit[0], tier);
}

/** One painted figure at a tier, as itself: for the screens where a player picks who to be. */
export function figurePicture(m: ArtManifest, look: string, tier: TierId): Portrait {
  const s = m.subjects[look];
  if (!s) return CREST;
  const t = tileAt(s, tier);
  return { kind: 'art', file: t.file, w: t.w, h: t.h, alt: altFor(s, t, ''), label: titleCase(t.label), sketch: false, step: 1, subject: look, ...crop(t) };
}

/** A race as painted, for a picker. */
export function racePicture(m: ArtManifest, raceId: string): Portrait {
  const r = m.races[raceId];
  return r ? { kind: 'art', file: r.file, w: r.w, h: r.h, alt: r.alt, label: '', sketch: false, step: 1 } : CREST;
}

export type ChroniclerPose = 'figure' | 'head-wry' | 'head-stern' | 'props';

/** The Chronicler: wry for most lines, stern for a costly win or a defeat, the full figure for the great moments. */
export function chroniclerPicture(m: ArtManifest, pose: ChroniclerPose): ArtImage {
  return m.chronicler[pose];
}
