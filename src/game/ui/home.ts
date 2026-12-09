import type { Portrait } from '../core/portraits';
import { bigButton, icon, portrait, row, tile, titleCrest } from './kit';
import { esc } from './text';

/** What the home screen shows. Plain data: the app works out who is playing and what comes next. */
export interface HomeView {
  /** The painting behind the title, where it is in the build. */
  art: string | undefined;
  /** "For Mark, from Matt & Becky": the link that opens the dedication. */
  dedication: string;
  /** A shared game that waits on this player. */
  waiting?: { id: string; title: string; others: number } | undefined;
  /** The commander, once one is chosen. Left out on a first visit. */
  commander?:
    | {
        picture: Portrait;
        name: string;
        classId: string;
        calling: string;
        path: string;
        /** The one main button: the battle in hand, a choice owed, the next mission or the map. */
        next: { action: string; id?: string; title: string; sub: string };
        /** A saved battle closes the modes that would replace it. */
        battleInHand: boolean;
        /** The letter, once the campaign is won. */
        letter?: string | undefined;
      }
    | undefined;
}

const ALT = 'A cloaked commander on a ridge at sunrise, looking over a river valley, with a great ship in the clouds';

function hero(v: HomeView, first: boolean): string {
  return `<header class="mg-hero ${first ? 'mg-hero--first' : 'mg-hero--back'}">
    ${v.art ? `<img src="${v.art}" alt="${ALT}" width="1440" height="960" decoding="async" fetchpriority="high">` : ''}
    <div class="mg-hero-shade"></div>
    <div class="mg-hero-lockup">
      ${titleCrest()}
      <h1 class="mg-h1">${first ? "Mark's<br>Gambit" : "Mark's Gambit"}</h1>
      ${first ? '<p class="mg-tagline">Seal your orders. Read the report. Outthink the field.</p>' : ''}
      <button class="mg-link mg-hero-link" data-action="show-dedication">${esc(v.dedication)}</button>
    </div>
  </header>`;
}

/** The home screen. A first visit shows one button and four tiles. A return shows the commander and what comes next. */
export function viewHome(v: HomeView): string {
  const c = v.commander;
  const strip = v.waiting
    ? `<button class="mg-row mg-row--call" data-action="band-resume" data-id="${esc(v.waiting.id)}"><span class="mg-row-icon">${icon('glass', 24)}</span><span class="mg-row-main"><span class="mg-row-title">The warband waits on you</span><span class="mg-row-sub">${esc(v.waiting.title)}${v.waiting.others > 0 ? `, and ${v.waiting.others} more under Play together` : ''}</span></span>${icon('next', 24)}</button>`
    : '';
  if (!c) {
    return `<section class="mg-screen mg-home">${hero(v, true)}
      <main class="mg-body mg-home-body">
        ${strip}
        ${bigButton('quick-start', 'Begin', 'Choose who you will be', { attrs: 'style="flex:none;min-height:64px"' })}
        <div class="mg-tiles">
          ${tile('post', 'people', 'Play together', 'One device, by post or a warband')}
          ${tile('tutorial', 'target', 'The drill yard', 'Learn the game in ten minutes')}
          ${tile('dispatch', 'calendar', 'Weekly Dispatch', 'One battle, the same for all')}
          ${tile('hall', 'cup', 'Hall of Commanders', 'Best scores on this device')}
        </div>
        <nav class="mg-foot-links"><button class="mg-link" data-action="slots">Save slots and codes</button><button class="mg-link" data-action="settings">Settings</button></nav>
      </main></section>`;
  }
  const next = bigButton(c.next.action, c.next.title, c.next.sub, { attrs: `${c.next.id ? `data-id="${esc(c.next.id)}" ` : ''}style="flex:none"` });
  return `<section class="mg-screen mg-home">${hero(v, false)}
    <main class="mg-body mg-home-body">
      ${strip}
      ${c.letter ? row('letter', 'letter', c.letter, 'The campaign is won. It is yours to read.', { cls: 'mg-row--call' }) : ''}
      <section class="mg-card mg-commander">
        <div class="mg-commander-head">
          ${portrait(c.picture, { w: 84, h: 104, zoom: 1.6, head: 0.36, name: c.name, classId: c.classId, eager: true })}
          <div class="mg-commander-words">
            <p class="mg-label">Your commander</p>
            <h2 class="mg-h3 mg-commander-name">${esc(c.name)}</h2>
            <p class="mg-small mg-commander-calling">${esc(c.calling)}</p>
            ${c.path ? `<p class="mg-small">${esc(c.path)}</p>` : ''}
          </div>
        </div>
        ${next}
      </section>
      <div class="mg-tiles mg-tiles--3 mg-home-tiles">
        ${tile('campaign', 'map', 'Campaign map')}
        ${tile('muster', 'shield', 'Your company')}
        ${tile('sheet', 'sheet', 'Your sheet')}
        ${tile('post', 'people', 'Play together')}
        ${tile('more', 'swords', 'More battles')}
        ${tile('hall', 'cup', 'Hall of Commanders')}
      </div>
      <nav class="mg-foot-links"><button class="mg-link" data-action="tutorial">Drill yard</button><button class="mg-link" data-action="slots">Save slots</button><button class="mg-link" data-action="settings">Settings</button></nav>
    </main></section>`;
}

/** Skirmish and Dungeons, behind one tile on the home screen. A mode that is closed keeps its row and says why. */
export function viewMore(v: { battleInHand: boolean }): string {
  return `<section class="mg-screen">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="title" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">More battles</h1></header>
    <main class="mg-body">
      ${row('skirmish', 'swords', 'Skirmish', v.battleInHand ? 'Closed while a battle is in hand.' : 'A new field every time.', { disabled: v.battleInHand })}
      ${row('dungeons', 'map', 'Dungeons', 'Three rooms and a boss.')}
      ${row('dispatch', 'calendar', 'The Weekly Dispatch', 'One battle, the same for all.')}
    </main></section>`;
}
