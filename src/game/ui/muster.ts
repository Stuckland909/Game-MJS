import { gameData } from '../config';
import { TIER_IDS } from '../core/portraits';
import { figures, figureTile, pictureCard } from './portrait';
import { esc } from './text';

/**
 * Choosing who to be. Nothing is chosen for the commander or for the family before the player picks.
 * Every choice here is a painted figure, so whatever is picked has a picture at level 1, level 10 and level 20.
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

/** Every figure on offer, in the order the classes are listed. Two figures of one class sit side by side. */
export function figureList(): Figure[] {
  const order = new Map(gameData.classes.map((c, i) => [c.id, i]));
  return figures()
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

/** The first screen of a new game: a name and a figure. Nothing is picked until the player picks it. */
export function viewPick(o: { name: string; look: string | undefined; note: string }): string {
  const f = figureOf(o.look);
  return `<section class="screen pick-screen">
    <h2>Who will you be?</h2>
    ${o.note}
    <label for="pick-name" class="field-label">Your name</label>
    <input id="pick-name" class="text-input" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(o.name)}">
    <p>Choose a figure. Each one is painted three times: as you start, at level 10 and at level 20.</p>
    ${figureCards('pick-look', o.look)}
    <p class="muted">Want a pairing that is not here, or your own stats and gear? <button class="small" data-action="create">Build a commander step by step</button></p>
    <div class="row sticky-row">
      <button class="primary" data-action="pick-go" ${f && o.name.trim() ? '' : 'disabled'}>${f ? `Begin as a ${esc(f.title)}` : 'Choose a figure'}</button>
      <button class="ghost" data-action="title">Back</button>
    </div>
  </section>`;
}

export interface MusterRow {
  id: string;
  name: string;
  trait: string;
  about: string;
  /** The figure picked, if any. */
  look: string | undefined;
  /** The picture card for the row: the figure picked, or a crest card. */
  art: string;
  /** "Elf Ranger. Damage. Aimed Shot, Hobbling Shot, Slip Away, Stand Behind Me." Empty until chosen. */
  facts: string;
  /** The ability kept under any calling. */
  gift: string;
}

/** The company chooses. One row per family member, and a figure for each before anyone marches. */
export function viewMuster(o: { rows: MusterRow[]; open: string | undefined; note: string; locked: boolean; cta: string }): string {
  const left = o.rows.filter((r) => !r.look).length;
  const rows = o.rows
    .map((r) => {
      const open = o.open === r.id && !o.locked;
      const f = figureOf(r.look);
      return `<div class="panel muster-row" id="muster-${esc(r.id)}">
        <div class="muster-head">${r.art}
          <div>
            <h3>${esc(r.name)}${r.trait ? `, ${esc(r.trait)}` : ''}</h3>
            ${r.about ? `<p class="muted">${esc(r.about)}</p>` : ''}
            <p>${f ? esc(r.facts) : 'Has not chosen yet.'}</p>
            ${r.gift ? `<p class="muted">Whatever ${esc(r.name)} becomes, ${esc(r.name)} keeps ${esc(r.gift)}.</p>` : ''}
            ${o.locked ? '' : `<button class="small ${f ? '' : 'primary'}" data-action="muster-open" data-id="${esc(r.id)}" aria-expanded="${open}">${open ? 'Close' : f ? `Change ${esc(r.name)}` : `Choose for ${esc(r.name)}`}</button>`}
          </div>
        </div>
        ${open ? figureCards('muster-pick', r.look, r.id) : ''}
      </div>`;
    })
    .join('');
  return `<section class="screen muster-screen">
    <h2>Your company</h2>
    ${o.note}
    <p>${o.locked ? 'A battle is in hand. Callings can change once it is over.' : 'Nothing is chosen for them. Pick a figure for each, or hand them the device and let them pick.'}</p>
    ${rows}
    <div class="row sticky-row">
      <button class="primary" data-action="muster-go" ${left ? 'disabled' : ''}>${left ? `${left} still to choose` : esc(o.cta)}</button>
      <button class="ghost" data-action="title">Back</button>
    </div>
  </section>`;
}
