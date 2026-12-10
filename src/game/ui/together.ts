/** Shared play: the hub that starts or joins a game, and the picker that asks who you are. */

import type { Portrait } from '../core/portraits';
import { WARBAND_MAX, WARBAND_MIN } from '../core/warband';
import { bigButton, dock, icon, portrait, roleMark, row } from './kit';
import { esc } from './text';

export interface HubView {
  /** A link or code this device has ready to send, already drawn. */
  sending: string;
  /** A warband game is open on this device. */
  resume: boolean;
  msg?: string | undefined;
  ok?: boolean | undefined;
  /** The game in the link had no seat left. */
  full?: boolean | undefined;
  /** Live rooms, drawn by the online module, or nothing while they are closed. */
  online: string;
  /** The warband games this device remembers, already drawn. */
  games: string;
}

/** Play together: start a game, or open what you were sent. */
export function viewTogether(v: HubView): string {
  const msg = v.msg ? `<p class="${v.ok === false ? 'warn-line' : 'notice'}" role="status">${esc(v.msg)}</p>` : '';
  const after = v.ok ? `<nav class="mg-foot-links"><button class="mg-link" data-action="hall">Hall of Commanders</button><button class="mg-link" data-action="dispatch">The Weekly Dispatch</button></nav>` : '';
  const full = v.full ? `<nav class="mg-foot-links"><button class="mg-link" data-action="band-new">Start a new warband game</button><button class="mg-link" data-action="menu">Main menu</button></nav>` : '';
  const live = v.online || row('', 'phone', 'Live rooms', 'Coming in the next expansion', { disabled: true, cls: 'mg-row--closed', end: `<span class="mg-tag">${icon('lock', 16)}Later</span>` });
  return `<section class="mg-screen mg-together">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="title" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">Play together</h1></header>
    <main class="mg-body">
      <p class="mg-muted">No account and no server. A link or a code carries the battle from one device to the next.</p>
      ${v.sending}
      ${v.resume ? bigButton('band-resume', 'Back to the warband game', '', { fit: true }) : ''}
      <p class="mg-label">Start a game</p>
      ${row('band-new', 'people', 'Warband', 'Two to ten players share one battle')}
      ${row('post-new', 'letter', 'Duel by post', 'Challenge one commander, turn by turn', { attrs: 'data-kind="duel"' })}
      ${row('duel-setup', 'phone', 'Pass and play', 'Two commanders, one device')}
      ${row('dispatch', 'calendar', 'The Weekly Dispatch', 'One battle a week, the same for all')}
      <nav class="mg-foot-links"><button class="mg-link" data-action="post-new" data-kind="coop">Share one command between two players</button></nav>
      <p class="mg-label">Join a game</p>
      <div class="mg-join">
        <input id="post-in" class="mg-input" type="text" aria-label="Paste a link or a code" placeholder="Paste a link or a code" autocomplete="off" autocapitalize="off" spellcheck="false">
        <button class="mg-btn mg-btn--fit" data-action="post-open">Open</button>
      </div>
      <p class="mg-small">A score, a challenge, an invite or a sealed turn. A score is fought again here before the board accepts it.</p>
      ${msg}${full}${after}
      ${live}
      ${v.games}
      <p class="mg-small">To share a score, open the Hall of Commanders and press Share beside it.</p>
    </main></section>`;
}

export interface WhoSeat {
  id: string;
  name: string;
  picture: Portrait;
  classId?: string | undefined;
  on: boolean;
  /** Why the seat cannot be taken: "Taken", or the word for someone who only rides along. */
  flag?: string | undefined;
  zoom?: number | undefined;
}

export interface WhoChoice {
  id: string;
  label: string;
  on: boolean;
  disabled?: boolean | undefined;
}

export interface WhoView {
  /** Opening an invite, not making a game. */
  join: boolean;
  paperTitle: string;
  paperLine: string;
  seats: WhoSeat[];
  /** The seat in hand, or a saved commander. */
  card?: { name: string; role: string; line: string; change?: string | undefined; keep?: { id: string; label: string; note: string } | undefined } | undefined;
  saved: WhoChoice[];
  showSaved: boolean;
  /** The host's choices: how many seats, which mission, how hard. */
  host?: { n: number; missions: WhoChoice[]; difficulty: WhoChoice[] } | undefined;
  mates: WhoChoice[];
  mateWanted: boolean;
  mateNote?: string | undefined;
  go: { title: string; sub: string };
  ok: boolean;
  need?: string | undefined;
  msg?: string | undefined;
  /** Why a seat in the grid cannot be taken at all. */
  shut?: string | undefined;
  /** The company editor sheet, when a calling is being changed. */
  editor: string;
}

const seg = (label: string, action: string, key: string, items: WhoChoice[]): string =>
  `<div class="mg-seg" role="group" aria-label="${esc(label)}">${items.map((c) => `<button class="mg-seg-btn${c.on ? ' is-on' : ''}" data-action="${action}" data-${key}="${esc(c.id)}" aria-pressed="${c.on}">${esc(c.label)}</button>`).join('')}</div>`;

const chips = (label: string, action: string, items: WhoChoice[]): string =>
  `<div class="mg-who-chips" role="group" aria-label="${esc(label)}">${items.map((c) => `<button class="mg-chip${c.on ? ' is-on' : ''}" data-action="${action}" data-id="${esc(c.id)}" aria-pressed="${c.on}"${c.disabled ? ' disabled' : ''}>${esc(c.label)}</button>`).join('')}</div>`;

/** Who are you: take a seat as one of the family, or bring a commander of your own. */
export function viewWho(v: WhoView): string {
  const seats = v.seats
    .map((s) => {
      const off = !!s.flag;
      return `<button class="mg-seat${s.on ? ' is-on' : ''}${off ? ' is-off' : ''}" data-action="band-hero" data-id="cast:${esc(s.id)}" aria-pressed="${s.on}"${off ? ' disabled' : ''}>${portrait(s.picture, { w: 64, h: 64, zoom: s.zoom ?? 1.9, head: 0.46, round: true, name: s.name, classId: s.classId, decorative: true, eager: true })}${off ? `<span class="mg-tag mg-seat-flag">${esc(s.flag ?? '')}</span>` : ''}<span>${esc(s.name)}</span></button>`;
    })
    .join('');
  const card = v.card
    ? `<section class="mg-card mg-who-card"><div class="mg-who-head"><h2 class="mg-h3">${esc(v.card.name)}</h2><span class="mg-role mg-role--${esc(v.card.role)}">${roleMark(v.card.role)}</span></div>
        <p class="mg-p">${esc(v.card.line)}</p>
        ${v.card.change ? `<button class="mg-link" data-action="band-calling" data-id="${esc(v.card.change)}">Change this calling</button>` : ''}
        ${v.card.keep ? `<p class="mg-p mg-who-keep"><button class="mg-btn mg-btn--ghost" data-action="band-keep" data-id="${esc(v.card.keep.id)}">${esc(v.card.keep.label)}</button><span class="mg-who-keep-note">${esc(v.card.keep.note)}</span></p>` : ''}</section>`
    : '';
  const host = v.host
    ? `<p class="mg-label">The game</p>
      <p class="mg-label">Players</p>
      <div class="mg-seg mg-seg--wrap" role="group" aria-label="Number of players">${Array.from({ length: WARBAND_MAX - WARBAND_MIN + 1 }, (_, i) => i + WARBAND_MIN)
        .map((n) => `<button class="mg-seg-btn${v.host?.n === n ? ' is-on' : ''}" data-action="band-n" data-value="${n}" aria-pressed="${v.host?.n === n}" aria-label="${n} players">${n}</button>`)
        .join('')}</div>
      ${chips('Mission', 'band-mission', v.host.missions)}
      ${seg('Difficulty', 'difficulty', 'value', v.host.difficulty)}`
    : '';
  const mates = v.mateWanted
    ? `<p class="mg-label">Bring one companion</p>
      ${chips('Companion', 'band-mate', v.mates)}
      <p class="mg-small">A companion who shares a name with a player, or who is already in the warband, cannot be picked.</p>
      ${v.mateNote ? `<p class="mg-small waiting-note">${esc(v.mateNote)}</p>` : ''}`
    : '';
  const saved = v.showSaved ? (v.saved.length ? chips('Saved commander', 'band-hero', v.saved) : `<p class="mg-small">This device holds no saved commander yet.</p>`) : '';
  return `<section class="mg-screen mg-who">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="post" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">Who are you?</h1></header>
    <main class="mg-body">
      <div class="mg-paper"><h2 class="mg-paper-title">${esc(v.paperTitle)}</h2><p class="mg-paper-p">${esc(v.paperLine)}</p></div>
      ${host}
      <p class="mg-label">Take a seat</p>
      <div class="mg-seats">${seats}</div>
      ${v.shut ? `<p class="mg-small">${esc(v.shut)}</p>` : ''}
      ${card}
      <nav class="mg-foot-links"><button class="mg-link" data-action="band-saved" aria-expanded="${v.showSaved}">Bring a saved commander</button><button class="mg-link" data-action="band-build">Build one</button></nav>
      ${saved}
      ${mates}
      <p class="mg-small">A co-op win gives experience, the gear the enemy drops and one piece of warband spoils that no solo battle gives. The enemy musters stronger for a larger warband.</p>
      ${v.msg ? `<p class="warn-line" role="status">${esc(v.msg)}</p>` : ''}
      ${!v.ok && v.need ? `<p class="mg-small" role="status">${esc(v.need)}</p>` : ''}
    </main>
    ${dock(bigButton('band-go', v.go.title, v.go.sub, { disabled: !v.ok }))}
    ${v.editor}
  </section>`;
}
