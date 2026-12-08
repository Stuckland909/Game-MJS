import type { Gender, Portrait, TierId } from '../core/portraits';
import { TIER_IDS } from '../core/portraits';
import { bigButton, dock, icon, portrait, roleTag } from './kit';
import { genderNote, genderSwitch, kinChipMark, kinNote, stageFigure } from './select';
import { esc } from './text';

/** One of the six who choose, as a card. */
export interface CompanyCard {
  id: string;
  name: string;
  /** "Elf Ranger". */
  calling: string;
  /** "Scout path", and the name fought under where one is set. */
  path: string;
  role: string;
  picture: Portrait;
  classId: string | undefined;
}

/** The sheet that changes one of the six. */
export interface CompanyEditor {
  id: string;
  name: string;
  /** "Shieldmaiden. Human Berserker." */
  headline: string;
  role: string;
  classId: string;
  stage: Portrait;
  tier: TierId;
  /** "Tank. Aimed Shot, Hobbling Shot." */
  facts: string;
  classes: { id: string; name: string; picture: Portrait; on: boolean }[];
  races: { id: string; name: string; on: boolean; sketch: boolean }[];
  specs: { id: string; name: string; on: boolean }[];
  /** The gender the switch shows, and the people it is shown for. */
  gender: Gender;
  raceId: string;
  traits: { id: string; name: string; body: string; on: boolean }[];
  /** The name fought under, as typed. */
  fightsAs: string;
  /** The ability kept under any calling. */
  gift: string;
  atStarter: boolean;
  /** True on the draw that opens the sheet, so it slides up once. */
  opening: boolean;
}

export interface CompanyView {
  cards: CompanyCard[];
  /** Those who come as they are, such as Basher. */
  fixed: { name: string; line: string; role: string; picture: Portrait; classId: string | undefined; zoom: number }[];
  /** The Chronicler's line, already escaped, with his picture. */
  note: string;
  /** A battle is in hand: callings hold until it is over. */
  locked: boolean;
  march: { action: string; id?: string | undefined; title: string; sub: string };
  editor?: CompanyEditor | undefined;
}

const TIER_WORD: Record<TierId, string> = { t1: 'Level 1', t2: 'Level 10', t3: 'Level 20' };

function card(c: CompanyCard, locked: boolean): string {
  return `<button class="mg-tile mg-company-card" data-action="muster-open" data-id="${esc(c.id)}" id="muster-${esc(c.id)}" aria-label="Change ${esc(c.name)}: ${esc(c.calling)}, ${esc(c.path)}"${locked ? ' disabled' : ''}>
    <span class="mg-company-face">${portrait(c.picture, { w: 140, h: 124, zoom: 1.25, head: 0.34, name: c.name, classId: c.classId, decorative: true })}${roleTag(c.role)}</span>
    <span class="mg-company-words"><span class="mg-tile-title">${esc(c.name)}</span><span class="mg-tile-sub">${esc(c.calling)}</span><span class="mg-tile-sub">${esc(c.path)}</span></span>
  </button>`;
}

export function companyEditor(e: CompanyEditor): string {
  const who = esc(e.id);
  const seg = `<div class="mg-seg">${TIER_IDS.map((t) => `<button class="mg-seg-btn${t === e.tier ? ' is-on' : ''}" data-action="muster-tier" data-id="${t}" aria-pressed="${t === e.tier}">${TIER_WORD[t]}</button>`).join('')}</div>`;
  const sketch = e.stage.kind === 'art' && e.stage.sketch;
  const classes = e.classes
    .map((c) => `<button class="mg-pick${c.on ? ' is-on' : ''}" data-action="muster-class" data-who="${who}" data-id="${esc(c.id)}" aria-pressed="${c.on}">${portrait(c.picture, { w: 76, h: 96, zoom: 1.75, head: 0.38, name: c.name, classId: c.id, decorative: true })}<span>${esc(c.name)}</span></button>`)
    .join('');
  const races = e.races
    .map((r) => `<button class="mg-chip${r.on ? ' is-on' : ''}" data-action="muster-race" data-who="${who}" data-id="${esc(r.id)}" aria-pressed="${r.on}">${esc(r.name)}${kinChipMark(r.id, e.classId)}${r.sketch ? `<span class="mg-chip-mark" title="Shown as a sketch">${icon('pencil', 16, 'sketch')}</span>` : ''}</button>`)
    .join('');
  const specs = e.specs.map((s) => `<button class="mg-chip${s.on ? ' is-on' : ''}" data-action="muster-spec" data-who="${who}" data-id="${esc(s.id)}" aria-pressed="${s.on}">${esc(s.name)}</button>`).join('');
  const picked = e.traits.filter((t) => t.on).length;
  const traits = e.traits
    .map((t) => `<button class="mg-option mg-option--trait${t.on ? ' is-on' : ''}" data-action="muster-trait" data-who="${who}" data-id="${esc(t.id)}" aria-pressed="${t.on}"><span class="mg-option-main"><span class="mg-option-title">${esc(t.name)}</span><span class="mg-option-sub">${esc(t.body)}</span></span></button>`)
    .join('');
  return `<div class="mg-overlay">
    <button class="mg-overlay-scrim" data-action="muster-close" aria-label="Close without more changes" tabindex="-1"></button>
    <section class="mg-sheet mg-company-sheet${e.opening ? ' is-opening' : ''}" role="dialog" aria-modal="true" aria-label="Change ${esc(e.name)}">
      <span class="mg-grabber"></span>
      <header class="mg-sheet-head"><div><h2 class="mg-h2">${esc(e.name)}</h2><p class="mg-small">${esc(e.headline)}</p></div><button class="mg-icon-btn" data-action="muster-close" aria-label="Close">${icon('close')}</button></header>
      <div class="mg-body mg-sheet-body" data-keep="company-sheet">
        <div class="mg-stage mg-company-stage${sketch ? ' mg-stage--sketch' : ''}">
          ${stageFigure(e.stage, 250, 8, { name: e.name, classId: e.classId, eager: true })}
          <div class="mg-stage-top">${roleTag(e.role)}${e.stage.kind === 'art' ? `<span class="mg-tag mg-tag--paper">${sketch ? 'Sketch' : 'Painted'}</span>` : ''}</div>
          <div class="mg-stage-foot mg-select-foot">${e.stage.kind === 'art' && e.stage.label ? `<span class="mg-tag mg-tag--paper mg-tier-name">${esc(e.stage.label)}</span>` : ''}${seg}</div>
        </div>
        <p class="mg-small">${esc(e.facts)}</p>
        <section><p class="mg-label">Class</p><div class="mg-rail" data-keep="company-classes">${classes}</div></section>
        <section><div class="mg-people-head"><p class="mg-label">People</p>${genderSwitch('muster-gender', e.gender, e.id)}</div><div class="mg-rail" data-keep="company-races">${races}</div>${kinNote(e.raceId, e.classId)}${genderNote(e.raceId, e.classId, e.gender)}</section>
        <section><p class="mg-label">Path</p><div class="mg-rail" data-keep="company-specs">${specs}</div></section>
        ${e.gift ? `<p class="mg-small">Whatever ${esc(e.name)} becomes, ${esc(e.name)} keeps ${esc(e.gift)}.</p>` : ''}
        <section class="mg-field"><label class="mg-label" for="muster-name-${who}">The name ${esc(e.name)} fights under</label>
          <input id="muster-name-${who}" class="mg-input muster-name" data-who="${who}" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(e.fightsAs)}"></section>
        <section><p class="mg-label">Traits</p><p class="mg-small">Two, if wanted. Each is a gain with a cost.</p><div class="mg-company-traits">${traits}</div>
          ${picked === 1 ? '<p class="mg-small" role="status">Pick one more trait, or tap it again to go without.</p>' : ''}</section>
      </div>
      <footer class="mg-dock"><button class="mg-btn mg-btn--ghost" data-action="muster-starter" data-who="${who}"${e.atStarter ? ' disabled' : ''}>Back to starter</button><button class="mg-btn mg-btn--primary" data-action="muster-close">Done</button></footer>
    </section>
  </div>`;
}

/** Your company: six cards two across, those who come as they are, and March. A tap on a card opens the editor sheet. */
export function viewCompany(v: CompanyView): string {
  const fixed = v.fixed
    .map(
      (f) =>
        `<div class="mg-row mg-company-fixed">${portrait(f.picture, { w: 56, h: 64, zoom: f.zoom, head: 0.4, name: f.name, classId: f.classId, decorative: true })}<span class="mg-row-main"><span class="mg-row-title">${esc(f.name)}</span><span class="mg-row-sub">${esc(f.line)}</span></span>${roleTag(f.role)}</div>`,
    )
    .join('');
  const march = bigButton(v.march.action, v.march.title, v.march.sub, { attrs: v.march.id ? `data-id="${esc(v.march.id)}"` : '' });
  return `<section class="mg-screen mg-company">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="title" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">Your company</h1><span class="mg-bar-note">${v.locked ? 'In battle' : `${v.cards.length === 6 ? 'Six' : v.cards.length} ready`}</span></header>
    <main class="mg-body">
      ${v.note}
      <div class="mg-tiles mg-company-grid">${v.cards.map((c) => card(c, v.locked)).join('')}</div>
      ${fixed}
      <p class="mg-small">${v.locked ? 'A battle is in hand. Callings can change once it is over.' : 'Tap a card to change a look, a people, a class or a path. Each one keeps their own title and gift.'}</p>
    </main>
    ${dock(march)}
    ${v.editor && !v.locked ? companyEditor(v.editor) : ''}
  </section>`;
}
