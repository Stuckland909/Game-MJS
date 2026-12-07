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

const share = z.number().min(0).max(1);
const tileSchema = imageSchema.extend({
  tier: tierId,
  label: z.string().min(2).max(40),
  /** The centre of the figure's head, as a share of the tile's width and height. A frame smaller than the tile is cropped around it. */
  focus: z.tuple([share, share]).optional(),
  /** A small copy of a tall tile, for a frame that draws the figure small. */
  thumb: z.object({ file: shipped, w: px, h: px, kb: z.number().int().min(1).max(199) }).optional(),
});
export type ArtTile = z.infer<typeof tileSchema>;

const subjectSchema = z.object({
  character: z.string().min(1).max(30).nullable(),
  race: slug,
  class: slug,
  spec: slug.nullable(),
  sheet: sheetFile,
  /** The painting belongs to the character named and stands for no one else. */
  reserved: z.boolean().optional(),
  cuts: z.array(z.union([z.number(), z.record(z.string(), z.number())])).max(8).optional(),
  tiers: z.tuple([tileSchema, tileSchema, tileSchema]),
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
      s.tiers.forEach((t, i) => {
        if (t.tier !== TIER_IDS[i]) ctx.addIssue({ code: 'custom', message: `Subject ${id} lists its tiers out of order` });
      });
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
    ...Object.values(m.subjects).flatMap((s) => s.tiers.flatMap((t) => (t.thumb ? [t.file, t.thumb.file] : [t.file]))),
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
    .filter(([, s]) => !s.reserved)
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
const crop = (t: ArtTile): { focus?: [number, number]; thumb?: { file: string; w: number; h: number } } => ({
  ...(t.focus ? { focus: t.focus } : {}),
  ...(t.thumb ? { thumb: { file: t.thumb.file, w: t.thumb.w, h: t.thumb.h } } : {}),
});

function fromSubject(id: string, s: ArtSubject, tier: TierId, step: Exclude<ArtStep, 5>, name: string): Portrait {
  const t = s.tiers[TIER_IDS.indexOf(tier)]!;
  return { kind: 'art', file: t.file, w: t.w, h: t.h, alt: altFor(s, t, name), label: t.label, sketch: step !== 1, step, subject: id, ...crop(t) };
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

/** Art painted with no specialisation counts for every specialisation of its class. A hero below level 10 has none yet. */
const specFits = (s: ArtSubject, specId: string | undefined): boolean => s.spec === null || specId === undefined || s.spec === specId;

function byClass(_m: ArtManifest, pool: [string, ArtSubject][], who: Who, tier: TierId): Portrait | undefined {
  const ofClass = pool.filter(([, s]) => s.class === who.classId);
  const exact = ofClass.find(([, s]) => who.raceId !== undefined && s.race === who.raceId && specFits(s, who.specId));
  if (exact) return fromSubject(exact[0], exact[1], tier, 1, who.name);
  // The same people in another specialisation is nearer than another people.
  const sameRace = ofClass.find(([, s]) => who.raceId !== undefined && s.race === who.raceId);
  if (sameRace) return fromSubject(sameRace[0], sameRace[1], tier, 3, who.name);
  // On another people the class's own figure stands in: the one painted in the specialisation, or else the first painted.
  const standIn = ofClass.find(([, s]) => s.spec !== null && s.spec === who.specId) ?? ofClass[0];
  if (standIn) return fromSubject(standIn[0], standIn[1], tier, specFits(standIn[1], who.specId) ? 2 : 3, who.name);
  return undefined;
}

/**
 * The hero's picture at a tier. Looks for the same race, class and specialisation, then the class and
 * specialisation on another race, then the class, then the race tile, then gives a crest card.
 * Anything past the first step is a stand-in and comes back marked as a sketch.
 */
export function heroPortrait(m: ArtManifest, classes: readonly ClassRef[], who: Who, tier: TierId): Portrait {
  const picked = pickedLook(m, classes, who, tier);
  if (picked) return picked;
  const pool = Object.entries(m.subjects).filter(([, s]) => !s.reserved && paintsClass(s, classes));
  return byClass(m, pool, who, tier) ?? fromRace(m, who.raceId);
}

/**
 * The figure the player picked, while it still paints the character's race and class.
 * It shows in full colour until a specialisation the figure does not show is taken. Then it shows as a sketch.
 */
function pickedLook(m: ArtManifest, classes: readonly ClassRef[], who: Who, tier: TierId): Portrait | undefined {
  const s = who.look ? m.subjects[who.look] : undefined;
  if (!s || !who.look || s.reserved || s.class !== who.classId || s.race !== who.raceId) return undefined;
  const fits = !paintsClass(s, classes) || specFits(s, who.specId);
  return fromSubject(who.look, s, tier, fits ? 1 : 3, who.name);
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
  const picked = who.look ? m.subjects[who.look] : undefined;
  if (picked && who.look && !picked.reserved && picked.class === who.classId && picked.race === who.raceId) return fromSubject(who.look, picked, tier, 1, who.name);
  if (!who.classId) return fromRace(m, who.raceId);
  const pool = Object.entries(m.subjects).filter(([, s]) => !s.reserved && paintsClass(s, classes));
  return byClass(m, pool, who, tier) ?? fromRace(m, who.raceId);
}

/** A class as painted, for a picker: the figure the class was painted on, at a tier. Not a stand-in for anyone. */
export function classPicture(m: ArtManifest, classes: readonly ClassRef[], classId: string, tier: TierId): Portrait {
  const hit = Object.entries(m.subjects).find(([, s]) => !s.reserved && s.class === classId && paintsClass(s, classes));
  if (!hit) return CREST;
  return figurePicture(m, hit[0], tier);
}

/** One painted figure at a tier, as itself: for the screens where a player picks who to be. */
export function figurePicture(m: ArtManifest, look: string, tier: TierId): Portrait {
  const s = m.subjects[look];
  if (!s) return CREST;
  const t = s.tiers[TIER_IDS.indexOf(tier)]!;
  return { kind: 'art', file: t.file, w: t.w, h: t.h, alt: altFor(s, t, ''), label: t.label, sketch: false, step: 1, subject: look, ...crop(t) };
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
