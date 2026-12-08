import { gameData } from '../config';
import { callingSheet } from '../core/calling';
import { kinOf } from '../core/character';
import { GENDERS, TIER_IDS, type Gender, type Portrait, type TierId } from '../core/portraits';
import { bigButton, dock, icon, portrait, roleTag } from './kit';
import { inHand } from './hand';
import { figureList, type Figure } from './muster';
import { castUrl, crestCard, figureTile, genderPainted, heroPicture, paintedOn } from './portrait';
import { esc } from './text';

/**
 * Character select: who the commander will be. One large figure on a stage, then the class, the people, the path
 * and the name. The screen opens on a ready choice, so one tap on the dock starts the game. See docs/UI-BRIEF.md.
 */

export interface SelectView {
  name: string;
  /** The figure of the class picked: its key in the art manifest. */
  look: string;
  raceId: string;
  specId: string | undefined;
  /** The gender the switch shows: the one chosen, or the one of the painting on the stage. */
  gender: Gender;
  /** The level the stage previews. It changes the picture only. */
  tier: TierId;
  /** The Chronicler's words for this screen, already escaped. */
  note: string;
}

const TIER_WORD: Record<TierId, string> = { t1: 'Level 1', t2: 'Level 10', t3: 'Level 20' };
const DEFAULT_FOCUS: [number, number] = [0.5, 0.14];

/** One whole figure at a set height, centred on its head. Past the frame's edges the picture fades into the parchment. */
export function stageFigure(p: Portrait, drawn: number, top: number, o: { name: string; classId?: string | undefined; eager?: boolean }): string {
  const url = p.kind === 'art' && paintedOn() ? castUrl(p.file) : undefined;
  if (p.kind !== 'art' || !url) return `<span class="mg-stage-crest">${crestCard(o.name, o.classId)}</span>`;
  const w = Math.round((p.w * drawn) / p.h);
  const x = (p.focus ?? DEFAULT_FOCUS)[0];
  return `<img src="${url}" alt="${esc(p.alt)}" width="${w}" height="${drawn}" style="width:${w}px;height:${drawn}px;left:calc(50% - ${Math.round(x * w)}px);top:${top}px" ${o.eager ? 'fetchpriority="high" ' : 'loading="lazy" '}decoding="async">${crestCard(o.name, o.classId, true)}`;
}

export const GENDER_WORD: Record<Gender, string> = { f: 'Woman', m: 'Man' };

/** The two-part switch beside the People label: Woman, Man. It changes the painting and nothing else. */
export function genderSwitch(action: string, on: Gender, who = ''): string {
  return `<div class="mg-seg mg-gender" role="group" aria-label="Figure">${GENDERS.map((g) => `<button class="mg-seg-btn${g === on ? ' is-on' : ''}" data-action="${action}" data-id="${g}"${who ? ` data-who="${esc(who)}"` : ''} aria-pressed="${g === on}">${GENDER_WORD[g]}</button>`).join('')}</div>`;
}

/** True when the class is one of the people's kindred callings, and the people have fewer of them than there are classes. */
export function kinMark(raceId: string, classId: string): boolean {
  const race = gameData.races.find((r) => r.id === raceId);
  return !!kinOf(race, classId) && (race?.kin?.classes.length ?? 0) < gameData.classes.length;
}

const kinStar = (): string => `<span class="mg-chip-mark mg-chip-kin" title="Kindred calling">${icon('star', 16, 'kindred calling')}</span>`;
/** The star a people's chip wears while the chosen class is one of its kindred callings. */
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

const paintedTag = (p: Portrait): string => (p.kind === 'art' ? `<span class="mg-tag mg-tag--paper">${p.sketch ? 'Sketch' : 'Painted'}</span>` : '');

/** The class rail: every class as its own painted figure at level 1. */
/** The class rail. Each face is the chosen people in that class, so a Dwarf sees a Dwarf Paladin and not the first one painted. */
function classRail(figures: readonly Figure[], look: string, face: (f: Figure) => Portrait): string {
  return figures
    .map((f) => {
      const cls = gameData.classes.find((c) => c.id === f.classId);
      const on = f.look === look;
      return `<button class="mg-pick${on ? ' is-on' : ''}" data-action="pick-look" data-id="${esc(f.look)}" aria-pressed="${on}">${portrait(face(f), { w: 76, h: 96, zoom: 1.75, head: 0.38, name: cls?.name ?? '', classId: f.classId, decorative: true })}<span>${esc(cls?.name ?? '')}</span></button>`;
    })
    .join('');
}

export function viewSelect(v: SelectView): string {
  const figures = figureList();
  const f = figures.find((x) => x.look === v.look) ?? figures[0]!;
  const cls = gameData.classes.find((c) => c.id === f.classId)!;
  const race = gameData.races.find((r) => r.id === v.raceId) ?? gameData.races[0]!;
  const title = `${race.name} ${cls.name}`;
  const who = (raceId: string) => ({ name: v.name || 'Your commander', raceId, classId: cls.id, specId: undefined, xp: 0, look: raceId === f.raceId ? f.look : undefined, gender: v.gender });
  const shown = heroPicture(who(race.id), v.tier);
  const trio = TIER_IDS.map((t) => heroPicture(who(race.id), t));
  const specs = cls.specs ?? [];
  const spec = specs.find((s) => s.id === v.specId && s.available);
  const name = v.name.trim();
  const ready = !!name && (!!spec || !specs.some((s) => s.available));
  const sketchNote = shown.kind === 'art' && shown.sketch ? `<p class="mg-small mg-sketch-note">${icon('pencil', 18)}Not painted yet for this class. It shows as a sketch.</p>` : '';
  const seg = `<div class="mg-seg">${TIER_IDS.map((t) => `<button class="mg-seg-btn${t === v.tier ? ' is-on' : ''}" data-action="pick-tier" data-id="${t}" aria-pressed="${t === v.tier}">${TIER_WORD[t]}</button>`).join('')}</div>`;
  const stage = `<div class="mg-stage mg-select-stage${shown.kind === 'art' && shown.sketch ? ' mg-stage--sketch' : ''}">
      ${stageFigure(shown, 500, 6, { name: title, classId: cls.id, eager: true })}
      <div class="mg-stage-top">${roleTag(spec?.role ?? cls.role ?? 'damage')}${paintedTag(shown)}</div>
      <div class="mg-stage-foot mg-select-foot">${shown.kind === 'art' ? `<span class="mg-tag mg-tag--paper mg-tier-name">${esc(shown.label)}</span>` : ''}${seg}</div>
    </div>`;
  // On a wide screen all three looks stand side by side and the switch is not needed.
  const wideTrio = `<div class="mg-select-trio">${trio
    .map(
      (p, i) =>
        `<div class="mg-stage mg-stage--whole${p.kind === 'art' && p.sketch ? ' mg-stage--sketch' : ''}">${stageFigure(p, 340, 14, { name: title, classId: cls.id })}<div class="mg-stage-top">${i === 0 ? roleTag(spec?.role ?? cls.role ?? 'damage') : '<span></span>'}${i === 2 ? paintedTag(p) : ''}</div><div class="mg-stage-foot mg-select-foot"><span class="mg-tag mg-tag--paper mg-tier-name"><b>${esc(TIER_WORD[TIER_IDS[i]!])}</b>${p.kind === 'art' ? `<span>${esc(p.label)}</span>` : ''}</span></div></div>`,
    )
    .join('')}</div>`;
  const people = gameData.races
    .map((r) => {
      const on = r.id === race.id;
      const pic = heroPicture(who(r.id), 't1');
      const drawn = pic.kind === 'art' && pic.sketch;
      return `<button class="mg-chip${on ? ' is-on' : ''}" data-action="pick-race" data-id="${esc(r.id)}" aria-pressed="${on}">${esc(r.name)}${kinChipMark(r.id, cls.id)}${drawn ? `<span class="mg-chip-mark" title="Shown as a sketch">${icon('pencil', 18, 'sketch')}</span>` : ''}</button>`;
    })
    .join('');
  const paths = specs
    .map((s) => {
      const on = s.id === spec?.id;
      return `<button class="mg-option${on ? ' is-on' : ''}" data-action="pick-spec" data-id="${esc(s.id)}" aria-pressed="${on}"${s.available ? '' : ' disabled'}><span class="mg-radio"></span><span class="mg-option-words"><span class="mg-option-name">${esc(s.name)}${s.available ? '' : ' <span class="mg-tag">Coming in the next expansion</span>'}</span><span class="mg-option-sub">${esc(s.blurb)}</span></span></button>`;
    })
    .join('');
  // What this commander starts with in hand. The painting cannot change, so a small drawing says it.
  const held = callingSheet(gameData, 'Commander', { raceId: race.id, classId: cls.id, ...(spec ? { specId: spec.id } : {}) });
  const sub = `${title}${spec ? `, ${spec.name} path` : ''}`;
  return `<section class="mg-screen mg-select">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="title" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">Who will you be?</h1></header>
    <main class="mg-body mg-select-body">
      <div class="mg-select-show">
        ${stage}${wideTrio}
        <div class="mg-select-title"><div class="mg-select-name"><h2 class="mg-h2">${esc(title)}</h2>${held ? inHand(held.weapon, held.offhand, { compact: true }) : ''}</div><p class="mg-p">${esc(cls.blurb)}</p></div>
      </div>
      <section class="mg-select-class"><p class="mg-label" id="pick-class-label">Class</p><div class="mg-rail mg-class-rail" data-keep="select-classes" role="group" aria-labelledby="pick-class-label">${classRail(figures, f.look, (x) => heroPicture({ name: '', raceId: race.id, classId: x.classId, specId: undefined, xp: 0, look: race.id === x.raceId ? x.look : undefined, gender: v.gender }, 't1'))}</div></section>
      <section class="mg-select-people" id="pick-race"><div class="mg-people-head"><p class="mg-label">People</p>${genderSwitch('pick-gender', v.gender)}</div><div class="mg-chips">${people}</div>
        <p class="mg-small"><strong class="mg-strong">${esc(race.trait.name)}.</strong> ${esc(race.trait.desc)}</p>${kinNote(race.id, cls.id)}${genderNote(race.id, cls.id, v.gender)}${sketchNote}</section>
      <section class="mg-select-path" id="pick-spec"><p class="mg-label">Path</p><p class="mg-small">You declare it now and take it up at level 10.</p>${paths}</section>
      <section class="mg-field mg-select-name"><label class="mg-label" for="pick-name">Your name</label>
        <input class="mg-input" id="pick-name" type="text" maxlength="20" autocomplete="given-name" autocapitalize="words" spellcheck="false" value="${esc(v.name)}"></section>
      <div class="mg-select-more">${v.note}<button class="mg-link" data-action="create">Build a commander step by step</button></div>
    </main>
    ${dock(bigButton('pick-go', name ? `Begin as ${name}` : 'Type a name to begin', sub, { disabled: !ready }))}
  </section>`;
}
