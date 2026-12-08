import { gameData } from '../config';
import { companionTraits, specsOf } from '../core/calling';
import { TIER_IDS } from '../core/portraits';
import { figures, figureTile, heroPicture, pictureCard } from './portrait';
import { esc } from './text';

/**
 * Choosing who to be. Nothing is chosen for the commander or for the family before the player picks.
 * The commander picks a painted figure and a specialisation, or builds a sheet step by step.
 * Each of the family picks a people, a class and a specialisation, with a name to fight under and two traits if wanted.
 */

export interface Figure {
  /** The figure's key in the art manifest. */
  look: string;
  raceId: string;
  classId: string;
  /** "Human Wizard". */
  title: string;
  role: string;
  blurb: string;
}

const ROLE_WORD: Record<string, string> = { damage: 'Damage', tank: 'Tank', healer: 'Healer' };

/** One figure for each class, in the order the classes are listed: the first one painted. The player may then change its people. */
export function figureList(): Figure[] {
  const order = new Map(gameData.classes.map((c, i) => [c.id, i]));
  const seen = new Set<string>();
  return figures()
    .filter((f) => (seen.has(f.classId) ? false : !!seen.add(f.classId)))
    .map((f) => {
      const race = gameData.races.find((r) => r.id === f.raceId);
      const cls = gameData.classes.find((c) => c.id === f.classId);
      return { ...f, title: `${race?.name ?? ''} ${cls?.name ?? ''}`.trim(), role: cls?.role ?? 'damage', blurb: cls?.blurb ?? '' };
    })
    .sort((a, b) => (order.get(a.classId) ?? 99) - (order.get(b.classId) ?? 99));
}

export const figureOf = (look: string | undefined): Figure | undefined => (look ? figureList().find((f) => f.look === look) : undefined);

/** The cards a player picks a figure from. The picked card opens to show the three looks the figure grows through. */
export function figureCards(action: string, selected: string | undefined, who = ''): string {
  const cards = figureList()
    .map((f) => {
      const on = f.look === selected;
      const art = pictureCard(figureTile(f.look, 't1'), { name: f.title, classId: f.classId, cls: 'sm', caption: '', inline: true });
      const looks = TIER_IDS.map((t) => figureTile(f.look, t));
      // The three names tell two figures of one class apart: a Recruit grows into a Champion, a Raider into a Warlord.
      const road = looks.map((p) => (p.kind === 'art' ? p.label : '')).filter(Boolean).join(', then ');
      const below = on && art ? `<span class="tier-strip">${looks.map((p) => pictureCard(p, { name: f.title, classId: f.classId, inline: true, note: false, caption: '' })).join('')}</span>` : '';
      const words = `<span class="card-title">${esc(f.title)} <span class="pill">${esc(ROLE_WORD[f.role] ?? f.role)}</span></span>
        <span class="card-body">${esc(f.blurb)}${road ? `<br><span class="muted">${esc(road)}.</span>` : ''}</span>`;
      return `<button class="card ${art ? 'with-art' : ''}" data-action="${action}" data-id="${esc(f.look)}" ${who ? `data-who="${esc(who)}"` : ''} aria-pressed="${on}">
        ${art ? `${art}<span class="card-text">${words}</span>${below}` : words}
      </button>`;
    })
    .join('');
  return `<div class="cards figure-cards">${cards}</div>`;
}

/** A row of small buttons, one pressed at most unless `many` is set. */
export function chips(action: string, items: readonly { id: string; label: string; tag?: string | undefined; body?: string | undefined }[], selected: readonly string[], who = '', cls = ''): string {
  return `<div class="chips ${cls}">${items
    .map(
      (i) =>
        `<button class="chip" data-action="${action}" data-id="${esc(i.id)}" ${who ? `data-who="${esc(who)}"` : ''} aria-pressed="${selected.includes(i.id)}">${esc(i.label)}${i.tag ? ` <span class="pill">${esc(i.tag)}</span>` : ''}${i.body ? `<span class="chip-body">${esc(i.body)}</span>` : ''}</button>`,
    )
    .join('')}</div>`;
}

/**
 * The specialisations of a class as chips, with the words of the one picked beneath.
 * A commander's specialisation may change the role, so the chip says which. A companion fights with the opening
 * kit of the class at every level and keeps the role of the class, so the chips for a companion say no role.
 */
export function specChips(action: string, classId: string, specId: string | undefined, who = ''): string {
  const specs = specsOf(gameData, classId);
  if (!specs.length) return '';
  const on = specs.find((x) => x.id === specId);
  return `${chips(action, specs.map((x) => ({ id: x.id, label: x.name, tag: x.role && !who ? ROLE_WORD[x.role] : undefined })), specId ? [specId] : [], who)}
    <p class="muted spec-words">${on ? esc(on.blurb) : 'Nothing is chosen yet. Pick one.'}</p>`;
}

/** The first screen of a new game: a name, a figure and a specialisation. Nothing is picked until the player picks it. */
export function viewPick(o: { name: string; look: string | undefined; raceId: string | undefined; specId: string | undefined; note: string }): string {
  const f = figureOf(o.look);
  const raceId = o.raceId ?? f?.raceId;
  const race = gameData.races.find((r) => r.id === raceId);
  const cls = gameData.classes.find((c) => c.id === f?.classId);
  const title = `${race?.name ?? ''} ${cls?.name ?? ''}`.trim();
  // The figure as painted shows on its card. Another people shows here, as painted or as a ledger sketch where no painting exists yet.
  const strip =
    f && raceId && raceId !== f.raceId
      ? `<div class="tier-strip muster-strip">${TIER_IDS.map((t) => pictureCard(heroPicture({ name: o.name || 'Your commander', raceId, classId: f.classId, specId: undefined, xp: 0, look: undefined }, t), { name: title, classId: f.classId, inline: true, note: false, caption: '' })).join('')}</div>`
      : '';
  const specs = f ? specsOf(gameData, f.classId) : [];
  const spec = specs.find((x) => x.id === o.specId);
  const ready = !!f && !!o.name.trim() && (!!spec || specs.length === 0);
  return `<section class="screen pick-screen">
    <h2>Who will you be?</h2>
    ${o.note}
    <label for="pick-name" class="field-label">Your name</label>
    <input id="pick-name" class="text-input" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(o.name)}">
    <p>Choose a class. Each one is painted three times: as you start, at level 10 and at level 20. You may then change its people.</p>
    ${figureCards('pick-look', o.look)}
    ${f ? `<div class="panel" id="pick-race"><h3>People</h3>${chips('pick-race', gameData.races.map((x) => ({ id: x.id, label: x.name })), raceId ? [raceId] : [])}${race ? `<p class="muted">${esc(race.trait.name)}: ${esc(race.trait.desc)}</p>` : ''}${strip}</div>` : ''}
    ${f && specs.length ? `<div class="panel" id="pick-spec"><h3>Choose a specialisation</h3><p>You declare it now and take it up at level 10.</p>${specChips('pick-spec', f.classId, o.specId)}</div>` : ''}
    <p class="muted">Want your own stats, traits and gear? <button class="small" data-action="create">Build a commander step by step</button></p>
    <div class="row sticky-row">
      <button class="primary" data-action="pick-go" ${ready ? '' : 'disabled'}>${f ? (ready || !o.name.trim() ? `Begin as ${/^[AEIOU]/.test(title) ? 'an' : 'a'} ${esc(title)}` : 'Choose a specialisation') : 'Choose a class'}</button>
      <button class="ghost" data-action="title">Back</button>
    </div>
  </section>`;
}

/** What has been picked for one of the family so far. It becomes a calling once it names a people and a class. */
export interface MusterEdit {
  gender?: 'm' | 'f' | undefined;
  raceId?: string | undefined;
  classId?: string | undefined;
  specId?: string | undefined;
  look?: string | undefined;
  name?: string | undefined;
  traits?: string[] | undefined;
}

export interface MusterRow {
  id: string;
  /** The person's own name, trait and words. */
  name: string;
  trait: string;
  about: string;
  /** The Chronicler's note on the card, where one fits what was chosen. */
  note: string;
  /** What is picked so far. */
  edit: MusterEdit;
  /** True once a people, a class and a specialisation are named. */
  ready: boolean;
  /** The picture card for the row: the pairing picked, or a crest card. */
  art: string;
  /** The pairing picked at level 1, level 10 and level 20, for the open row. Empty until a people and a class are named. */
  strip: string;
  /** "Fights as Thorna. Orc Druid, Guardian." Empty until a people and a class are named. */
  title: string;
  /** "Tank. Aimed Shot, Hobbling Shot, Slip Away, Stand Behind Me." Empty until a people and a class are named. */
  facts: string;
  /** The ability kept under any calling. */
  gift: string;
}

/** The pickers of an open row: a name, a people, a class, a specialisation and two traits. */
function editor(r: MusterRow): string {
  const d = r.edit;
  const cls = gameData.classes.find((c) => c.id === d.classId);
  const race = gameData.races.find((x) => x.id === d.raceId);
  const painted = (classId: string): boolean => !!d.raceId && figures().some((f) => f.raceId === d.raceId && f.classId === classId);
  const picked = d.traits ?? [];
  const traits = companionTraits(gameData).map((t) => ({ id: t.id, label: t.name, body: `${t.benefit.text} ${t.cost.text}` }));
  return `<div class="muster-edit">
    <label for="muster-name-${esc(r.id)}" class="field-label">The name ${esc(r.name)} fights under</label>
    <input id="muster-name-${esc(r.id)}" class="text-input muster-name" data-who="${esc(r.id)}" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(d.name ?? r.name)}">
    <h4>People</h4>
    ${chips('muster-race', gameData.races.map((x) => ({ id: x.id, label: x.name })), d.raceId ? [d.raceId] : [], r.id)}
    ${race ? `<p class="muted">${esc(race.trait.name)}: ${esc(race.trait.desc)}</p>` : ''}
    <h4>Class</h4>
    ${chips('muster-class', gameData.classes.filter((c) => c.available).map((c) => ({ id: c.id, label: c.name, tag: `${ROLE_WORD[c.role ?? 'damage'] ?? ''}${painted(c.id) ? ', painted' : ''}` })), d.classId ? [d.classId] : [], r.id)}
    ${cls ? `<p class="muted">${esc(cls.blurb)}</p>` : ''}
    ${r.strip}
    ${cls ? `<h4>Specialisation</h4>${specChips('muster-spec', cls.id, d.specId, r.id)}<p class="muted">For a companion the specialisation sets the title. In battle a companion fights with the opening kit of the class at every level.</p>` : ''}
    <h4>Traits <span class="muted">two, if wanted</span></h4>
    ${chips('muster-trait', traits, picked, r.id, 'trait-chips')}
    ${picked.length === 1 ? `<p class="muted" role="status">Pick one more trait, or tap it again to go without.</p>` : ''}
    ${r.ready ? `<div class="row"><button class="small primary" data-action="muster-next" data-id="${esc(r.id)}">${esc(r.name)} is ready</button></div>` : ''}
  </div>`;
}

/** The company chooses. One row per family member, and a calling for each before anyone marches. */
export function viewMuster(o: { rows: MusterRow[]; open: string | undefined; note: string; locked: boolean; cta: string }): string {
  const left = o.rows.filter((r) => !r.ready).length;
  const rows = o.rows
    .map((r) => {
      const open = o.open === r.id && !o.locked;
      const begun = !!r.title;
      const want = [r.edit.raceId ? '' : 'a people', r.edit.classId ? '' : 'a class', r.edit.specId ? '' : 'a specialisation'].filter(Boolean);
      const state = r.ready ? `${esc(r.title)} ${esc(r.facts)}` : begun ? `${esc(r.title)} Still to choose: ${esc(want.join(' and '))}.` : r.edit.raceId || r.edit.classId ? `Still to choose: ${esc(want.join(', '))}.` : 'Has not chosen yet.';
      return `<div class="panel muster-row" id="muster-${esc(r.id)}">
        <div class="muster-head">${r.art}
          <div>
            <h3>${esc(r.name)}${r.trait ? `, ${esc(r.trait)}` : ''}</h3>
            ${r.about ? `<p class="muted">${esc(r.about)}</p>` : ''}
            ${r.note ? `<p class="card-note"><em>${esc(r.note)}</em></p>` : ''}
            <p>${state}</p>
            ${r.gift ? `<p class="muted">Whatever ${esc(r.name)} becomes, ${esc(r.name)} keeps ${esc(r.gift)}.</p>` : ''}
            ${o.locked ? '' : `<button class="small ${r.ready ? '' : 'primary'}" data-action="muster-open" data-id="${esc(r.id)}" aria-expanded="${open}">${open ? 'Close' : r.ready ? `Change ${esc(r.name)}` : `Choose for ${esc(r.name)}`}</button>`}
          </div>
        </div>
        ${open ? editor(r) : ''}
      </div>`;
    })
    .join('');
  return `<section class="screen muster-screen">
    <h2>Your company</h2>
    ${o.note}
    <p>${o.locked ? 'A battle is in hand. Callings can change once it is over.' : 'Nothing is chosen for them. Pick a people, a class and a specialisation for each, or hand them the device and let them pick.'}</p>
    ${rows}
    <div class="row sticky-row">
      <button class="primary" data-action="muster-go" ${left ? 'disabled' : ''}>${left ? `${left} still to choose` : esc(o.cta)}</button>
      <button class="ghost" data-action="title">Back</button>
    </div>
  </section>`;
}
