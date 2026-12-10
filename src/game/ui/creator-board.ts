import { gameData } from '../config';
import { kinOf } from '../core/character';
import { GENDERS, TIER_IDS, viewFile, viewsOf, type Gender, type Portrait, type TierId, type ViewId } from '../core/portraits';
import { icon, portrait, roleTag, rolesTag } from './kit';
import { castUrl, crestCard, genderPainted, paintedOn } from './portrait';
import { esc } from './text';

/**
 * The creator board: the one place a people and a class are chosen, wherever a character is made.
 * Peoples stand at the side as faces, classes run along the foot as faces, and one whole figure stands on the stage.
 * The pick screen and the company editor both draw it. See docs/CREATOR-PLAN.md.
 */

export const GENDER_WORD: Record<Gender, string> = { f: 'Woman', m: 'Man' };
export const TIER_WORD: Record<TierId, string> = { t1: 'Level 1', t2: 'Level 10', t3: 'Level 20' };
const TIER_SHORT: Record<TierId, string> = { t1: '1', t2: '10', t3: '20' };
const VIEW_WORD: Record<ViewId, string> = { front: 'Front', right: 'Right side', back: 'Back', left: 'Left side' };
const DEFAULT_FOCUS: [number, number] = [0.5, 0.14];

export interface BoardPeople {
  id: string;
  name: string;
  /** The face on the rail: this people in the class chosen. */
  face: Portrait;
  on: boolean;
}

export interface BoardClass {
  /** What the tap sends: the figure's key on the pick screen, the class id in the company editor. */
  id: string;
  classId: string;
  name: string;
  /** The face on the rail: the people chosen in this class. */
  face: Portrait;
  on: boolean;
  /** Why this class is closed to the people chosen. Absent when it is open. */
  closed?: string | undefined;
}

export interface Board {
  /** The start of every action name the board sends: "pick" or "muster". */
  act: string;
  /** The action a class sends: "pick-look" or "muster-class". */
  classAction: string;
  /** Whose board this is, for the company editor. */
  who?: string | undefined;
  /** "Elf Ranger". */
  title: string;
  raceId: string;
  classId: string;
  role: string;
  /** Every role the class offers, where no path is chosen yet. Absent: the one role above. */
  roles?: readonly string[] | undefined;
  gender: Gender;
  tier: TierId;
  /** The side of the figure asked for. The board falls back to the front where that side is not painted. */
  view: ViewId;
  stage: Portrait;
  peoples: BoardPeople[];
  classes: BoardClass[];
  /** What the class starts with in hand, as drawn tiles. Already markup. */
  hand: string;
  /** One sentence the board says once: why a closed class did not select, or what the choice fell to. */
  said?: string | undefined;
}

/** One whole figure at a set height, centred on its head. Past the frame's edges the picture fades into the parchment. */
export function stageFigure(p: Portrait, drawn: number, top: number, o: { name: string; classId?: string | undefined; eager?: boolean }): string {
  const url = p.kind === 'art' && paintedOn() ? castUrl(p.file) : undefined;
  if (p.kind !== 'art' || !url) return `<span class="mg-stage-crest">${crestCard(o.name, o.classId)}</span>`;
  const w = Math.round((p.w * drawn) / p.h);
  const x = (p.focus ?? DEFAULT_FOCUS)[0];
  return `<img src="${url}" alt="${esc(p.alt)}" width="${w}" height="${drawn}" style="width:${w}px;height:${drawn}px;left:calc(50% - ${Math.round(x * w)}px);top:${top}px" ${o.eager ? 'fetchpriority="high" ' : 'loading="lazy" '}decoding="async">${crestCard(o.name, o.classId, true)}`;
}

/**
 * The same figure sized by the stage and not by a number, so one drawing fits a phone and a desk.
 * It shows one side at a time. A side painted only from the other flank is the same file, mirrored.
 */
export function wholeFigure(p: Portrait, view: ViewId, o: { name: string; classId?: string | undefined }): string {
  const side = p.kind === 'art' && paintedOn() ? viewFile(p, view) : undefined;
  const url = side ? castUrl(side.file) : undefined;
  if (p.kind !== 'art' || !side || !url) return `<span class="mg-stage-crest">${crestCard(o.name, o.classId)}</span>`;
  const x = (side.focus ?? DEFAULT_FOCUS)[0];
  // A mirrored side comes with its head already counted from the mirrored edge.
  const at = Math.round(x * 1000) / 10;
  const alt = view === 'front' ? p.alt : `${p.alt}, ${VIEW_WORD[view].toLowerCase()}`;
  return `<img class="mg-whole" draggable="false" src="${url}" alt="${esc(alt)}" width="${side.w}" height="${side.h}" style="transform:translateX(-${at}%)${side.mirrored ? ' scaleX(-1)' : ''}" fetchpriority="high" decoding="async">${crestCard(o.name, o.classId, true)}`;
}

/** The two-part switch: Woman, Man. It changes the painting and nothing else. */
export function genderSwitch(action: string, on: Gender, who = ''): string {
  return `<div class="mg-seg mg-gender" role="group" aria-label="Figure">${GENDERS.map((g) => `<button class="mg-seg-btn${g === on ? ' is-on' : ''}" data-action="${action}" data-id="${g}"${who ? ` data-who="${esc(who)}"` : ''} aria-pressed="${g === on}">${GENDER_WORD[g]}</button>`).join('')}</div>`;
}

/** The three-part switch: the look at level 1, 10 and 20. It changes the painting and nothing else. */
export function levelSwitch(action: string, on: TierId): string {
  // On a narrow screen only the first part keeps the word, so the row reads "Level 1, 10, 20" and fits beside the other switch.
  return `<div class="mg-seg mg-level" role="group" aria-label="Level shown">${TIER_IDS.map((t) => `<button class="mg-seg-btn${t === on ? ' is-on' : ''}" data-action="${action}" data-id="${t}" aria-pressed="${t === on}" aria-label="${TIER_WORD[t]}"><span class="mg-level-word">Level </span>${TIER_SHORT[t]}</button>`).join('')}</div>`;
}

/** True when the class is one of the people's kindred callings, and the people have fewer of them than there are classes. */
export function kinMark(raceId: string, classId: string): boolean {
  const race = gameData.races.find((r) => r.id === raceId);
  return !!kinOf(race, classId) && (race?.kin?.classes.length ?? 0) < gameData.classes.length;
}

const kinStar = (): string => `<span class="mg-chip-mark mg-chip-kin" title="Kindred calling">${icon('star', 16, 'kindred calling')}</span>`;
/** The star a people wears while the chosen class is one of its kindred callings. */
export const kinChipMark = (raceId: string, classId: string): string => (kinMark(raceId, classId) ? kinStar() : '');

/** The line under the people: which callings they take to, and what a hero of one of them gains. */
export function kinNote(raceId: string, classId: string): string {
  const race = gameData.races.find((r) => r.id === raceId);
  const kin = race?.kin;
  if (!race || !kin) return '';
  const name = (id: string): string => gameData.classes.find((c) => c.id === id)?.name ?? '';
  const on = kin.classes.includes(classId);
  const every = kin.classes.length >= gameData.classes.length;
  const words = every
    ? `At home in every calling. ${kin.desc}`
    : on
      ? `${name(classId)} is a kindred calling. ${kin.desc}`
      : `Kindred callings: ${kin.classes.map(name).filter(Boolean).join(', ')}. In one of them: ${kin.desc}`;
  return `<p class="mg-small mg-kin${on ? ' is-on' : ''}">${icon('star', 18)}<span><strong class="mg-strong">${esc(kin.name)}.</strong> ${esc(words)}</span></p>`;
}

/** What to say under the people when the gender chosen has no painting yet, or the people are constructs. */
export function genderNote(raceId: string, classId: string, gender: Gender): string {
  if (!genderPainted(raceId, classId, gender)) return `<p class="mg-small mg-gender-note">This painting as a ${GENDER_WORD[gender].toLowerCase()} is still to come. The other one shows until then.</p>`;
  if (raceId === 'forgeborn') return '<p class="mg-small mg-gender-note">The Forgeborn are built, not born. Woman shows the slim frame and Man the broad frame.</p>';
  return '';
}

const who = (b: Board): string => (b.who ? ` data-who="${esc(b.who)}"` : '');

function peopleRail(b: Board): string {
  return b.peoples
    .map((r) => {
      const kin = kinMark(r.id, b.classId);
      const drawn = r.face.kind === 'art' && r.face.sketch;
      const label = `${r.name}${kin ? ', kindred calling' : ''}${drawn ? ', shown as a sketch' : ''}`;
      return `<button class="mg-face${r.on ? ' is-on' : ''}" data-action="${b.act}-race"${who(b)} data-id="${esc(r.id)}" aria-pressed="${r.on}" aria-label="${esc(label)}" title="${esc(r.name)}">${portrait(r.face, { w: 48, h: 48, zoom: 2.3, head: 0.46, name: r.name, classId: b.classId, decorative: true })}<span class="mg-face-name">${esc(r.name)}</span>${kin ? `<span class="mg-badge mg-badge--kin">${icon('star', 14)}</span>` : ''}</button>`;
    })
    .join('');
}

function classRail(b: Board): string {
  return b.classes
    .map((c) => {
      const kin = kinMark(b.raceId, c.classId);
      const face = portrait(c.face, { w: 72, h: 76, zoom: 1.75, head: 0.4, name: c.name, classId: c.classId, decorative: true });
      if (c.closed) {
        return `<button class="mg-pick is-shut" data-action="${b.act}-shut"${who(b)} data-id="${esc(c.classId)}" aria-disabled="true" aria-label="${esc(`${c.name}, closed. ${c.closed}`)}">${face}<span>${esc(c.name)}</span><span class="mg-badge mg-badge--shut">${icon('lock', 14)}</span></button>`;
      }
      return `<button class="mg-pick${c.on ? ' is-on' : ''}" data-action="${b.classAction}"${who(b)} data-id="${esc(c.id)}" aria-pressed="${c.on}"${kin ? ` aria-label="${esc(`${c.name}, kindred calling`)}"` : ''}>${face}<span>${esc(c.name)}</span>${kin ? `<span class="mg-badge mg-badge--kin">${icon('star', 14)}</span>` : ''}</button>`;
    })
    .join('');
}

/** The stage: the whole figure, its role and whether it is painted, its name at this level, and the turn arrows where more than one side is painted. */
export function boardStage(b: Pick<Board, 'act' | 'who' | 'title' | 'classId' | 'role' | 'roles' | 'stage' | 'view'>, extra = ''): string {
  const p = b.stage;
  const sides = viewsOf(p);
  const view = sides.includes(b.view) ? b.view : 'front';
  const sketch = p.kind === 'art' && p.sketch;
  const w = b.who ? ` data-who="${esc(b.who)}"` : '';
  const turn =
    sides.length > 1
      ? `<button class="mg-icon-btn mg-turn mg-turn--left" data-action="${b.act}-turn"${w} data-id="-1" aria-label="Turn the figure left">${icon('back')}</button><button class="mg-icon-btn mg-turn mg-turn--right" data-action="${b.act}-turn"${w} data-id="1" aria-label="Turn the figure right">${icon('next')}</button>`
      : '';
  const mark = sides.length > 1 ? `<span class="mg-tag mg-tag--paper mg-view-mark" role="status">${VIEW_WORD[view]}</span>` : '';
  return `<div class="mg-stage mg-board-stage${sketch ? ' mg-stage--sketch' : ''}${extra ? ` ${extra}` : ''}"${sides.length > 1 ? ' data-turns="1"' : ''}>
      ${wholeFigure(p, view, { name: b.title, classId: b.classId })}
      <div class="mg-stage-top">${b.roles && b.roles.length > 1 ? rolesTag(b.roles) : roleTag(b.role)}${p.kind === 'art' ? `<span class="mg-tag mg-tag--paper">${sketch ? 'Sketch' : 'Painted'}</span>` : ''}</div>
      ${turn}
      <div class="mg-stage-foot mg-board-foot">${mark}<span class="mg-tag mg-tag--paper mg-tier-name"><h2 class="mg-tier-title">${esc(b.title)}</h2>${p.kind === 'art' && p.label ? `<span>${esc(p.label)}</span>` : ''}</span></div>
    </div>`;
}

/** The whole board. The screen around it adds the bar, the way on and whatever else it asks. */
export function viewBoard(b: Board): string {
  const race = gameData.races.find((r) => r.id === b.raceId);
  const cls = gameData.classes.find((c) => c.id === b.classId);
  const sketch = b.stage.kind === 'art' && b.stage.sketch;
  const sketchNote = sketch ? `<p class="mg-small mg-sketch-note">${icon('pencil', 18)}Not painted yet for this class. It shows as a sketch.</p>` : '';
  const id = `${b.act}${b.who ? `-${esc(b.who)}` : ''}`;
  return `<div class="mg-board">
    <div class="mg-board-switches">${genderSwitch(`${b.act}-gender`, b.gender, b.who ?? '')}${levelSwitch(`${b.act}-tier`, b.tier)}</div>
    <div class="mg-board-people" role="group" aria-label="People">${peopleRail(b)}</div>
    ${boardStage(b)}
    <section class="mg-board-classes"><p class="mg-label" id="${id}-class-label">Class</p><div class="mg-rail mg-class-rail" data-keep="${id}-classes" role="group" aria-labelledby="${id}-class-label">${classRail(b)}</div>${b.said ? `<p class="mg-small mg-board-said" role="status">${icon('lock', 18)}<span>${esc(b.said)}</span></p>` : ''}</section>
    <div class="mg-board-panels">
      <section class="mg-panel mg-select-people"><p class="mg-label">People</p><h3 class="mg-h3">${esc(race?.name ?? '')}</h3>
        ${race ? `<p class="mg-small"><strong class="mg-strong">${esc(race.trait.name)}.</strong> ${esc(race.trait.desc)}</p>` : ''}${kinNote(b.raceId, b.classId)}${genderNote(b.raceId, b.classId, b.gender)}${sketchNote}</section>
      <section class="mg-panel mg-board-class"><p class="mg-label">Class</p><div class="mg-select-name"><h3 class="mg-h3">${esc(cls?.name ?? '')}</h3>${b.hand}</div>
        <p class="mg-small">${esc(cls?.blurb ?? '')}</p></section>
    </div>
  </div>`;
}
