import { z } from 'zod';
import type { PostDeps } from '../core/post';
import { unpack } from '../core/post';
import { FIRST_NAME, WARBAND_MAX, WARBAND_MIN, packWarband, readWarband, type WarbandGame } from '../core/warband';
import { cleanName } from './creator';
import { load, store, STORE } from './store';
import { esc } from './text';

/**
 * The warband on this device: the games it remembers, and the screens that show a game before the battle.
 * The battle itself is drawn by the usual battle screen. Nothing here trusts what it loads.
 */

/** A first name for a seat: letters first, then letters, digits, a space, hyphen or apostrophe. */
export function bandName(raw: string): string {
  return cleanName(raw).replace(/^[^\p{L}]+/u, '');
}
export const goodBandName = (s: string): boolean => FIRST_NAME.test(s);


export interface BandRec {
  game: WarbandGame;
  /** The seat this device holds. */
  seat: number;
  /** How many resolved turns this device has already shown a report for. */
  seen: number;
  at: number;
}

const MAX_KEPT = 6;
const recSchema = z.object({ code: z.string().max(60_000), seat: z.number().int().min(0).max(3), seen: z.number().int().min(0).max(60), at: z.number() });
const filesSchema = z.object({ v: z.literal(1), games: z.record(z.string().max(12), recSchema) });

/** The games this device remembers. Each is read again, so a damaged or doctored save is dropped. */
export function loadBands(deps: PostDeps): Record<string, BandRec> {
  const parsed = filesSchema.safeParse(load<unknown>(STORE.bands, null));
  const out: Record<string, BandRec> = {};
  if (!parsed.success) return out;
  for (const [id, r] of Object.entries(parsed.data.games)) {
    const u = unpack(r.code);
    const read = u.ok ? readWarband(deps, u.payload) : undefined;
    if (!read?.ok || read.game.id !== id || r.seat >= read.game.n || !read.game.pl[r.seat] || r.seen > read.game.l.length) continue;
    out[id] = { game: read.game, seat: r.seat, seen: r.seen, at: r.at };
  }
  return out;
}

export function saveBands(recs: Record<string, BandRec>): void {
  const newest = Object.values(recs)
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_KEPT);
  const games: Record<string, z.infer<typeof recSchema>> = {};
  for (const r of newest) games[r.game.id] = { code: packWarband(r.game), seat: r.seat, seen: r.seen, at: r.at };
  store(STORE.bands, { v: 1, games });
}

/** The link and code box. Its ids and buttons are the ones the play by post screen uses, so copy and send work the same. */
export function shareBox(h: { title: string; about: string; link: string; code: string; copied?: string; canShare: boolean }): string {
  return `<div class="panel band-share"><h3>${esc(h.title)}</h3>
    <p>${esc(h.about)}</p>
    <label for="post-link"><strong>Link.</strong> Post it in your group chat.</label>
    <textarea id="post-link" class="code-box" readonly rows="3">${esc(h.link)}</textarea>
    ${h.link.length > 2000 ? `<p class="muted">This link is long. If a messaging app cuts it short, send the code instead.</p>` : ''}
    <label for="post-code"><strong>Code.</strong> The same thing as text, to paste into the box on the play by post screen.</label>
    <textarea id="post-code" class="code-box" readonly rows="3">${esc(h.code)}</textarea>
    ${h.copied ? `<p class="notice" role="status">${esc(h.copied)}</p>` : ''}
    <div class="row"><button class="primary" data-action="post-copy" data-what="link">Copy the link</button><button data-action="post-copy" data-what="code">Copy the code</button>${h.canShare ? `<button data-action="post-send">Send</button>` : ''}</div>
  </div>`;
}

export interface Choice {
  id: string;
  label: string;
  on: boolean;
  disabled?: boolean;
}

export interface SetupView {
  /** Opening an invite, not making one. */
  join: boolean;
  title: string;
  intro: string;
  n: number;
  names: string[];
  /** Joining: which seats are taken already. */
  taken: boolean[];
  seat: number | undefined;
  missionTitle: string;
  /** The mission and difficulty pickers, for the host only. */
  pickers: { missions: Choice[]; difficultyRow: string };
  heroes: Choice[];
  mates: Choice[];
  mateWanted: boolean;
  /** Why some of the family cannot be picked, where that is so. */
  mateNote?: string;
  go: string;
  ok: boolean;
  /** What is still missing, shown while the button is off. */
  need?: string | undefined;
  msg: string | undefined;
}

const group = (label: string, action: string, items: Choice[], extra = ''): string =>
  `<div class="row wrap" role="group" aria-label="${esc(label)}">${items.map((c) => `<button class="small" data-action="${action}" data-id="${esc(c.id)}" ${extra} aria-pressed="${c.on}" ${c.disabled ? 'disabled' : ''}>${esc(c.label)}</button>`).join('')}</div>`;

/** The setup screen: the host making the game, or a player opening an invite and taking a seat. */
export function viewBandSetup(v: SetupView): string {
  const names = v.join
    ? `<div class="panel"><h3>Which seat is yours?</h3>
        <p>Pick your name from the open seats. Your seat is then yours for the whole battle.</p>
        <div class="row wrap band-names" role="group" aria-label="Open seats">${v.names
          .map((n, i) => (v.taken[i] ? '' : `<button data-action="band-seat" data-seat="${i}" aria-pressed="${v.seat === i}">${esc(n)}</button>`))
          .join('')}</div>
        <p class="muted">Already seated: ${esc(v.names.filter((_, i) => v.taken[i]).join(', ') || 'no one yet')}.</p></div>`
    : `<div class="panel"><h3>The players</h3>
        <div class="row wrap" role="group" aria-label="Number of players">${Array.from({ length: WARBAND_MAX - WARBAND_MIN + 1 }, (_, i) => i + WARBAND_MIN).map((n) => `<button class="small" data-action="band-n" data-value="${n}" aria-pressed="${v.n === n}" aria-label="${n} players">${n}</button>`).join('')} <span class="muted">players</span></div>
        <p class="muted">Type each player's first name. A friend picks theirs from the list when they open the invite.</p>
        ${v.names
          .slice(0, v.n)
          .map((n, i) => `<div class="band-field"><label for="band-name-${i}"><strong>${i === 0 ? 'You, seat 1' : `Seat ${i + 1}`}</strong></label><input id="band-name-${i}" class="text-input" type="text" maxlength="20" autocomplete="off" value="${esc(n)}"></div>`)
          .join('')}</div>`;
  const mission = v.join
    ? `<div class="panel"><h3>The mission</h3><p><strong>${esc(v.missionTitle)}</strong></p></div>`
    : `<div class="panel"><h3>The mission</h3>${group('Mission', 'band-mission', v.pickers.missions)}${v.pickers.difficultyRow}</div>`;
  const mine =
    !v.join || v.seat !== undefined
      ? `<div class="panel"><h3>Your commander</h3>
          ${group('Commander', 'band-hero', v.heroes)}
          ${v.mateWanted ? `<p><strong>Companion.</strong> Pick one to fight beside your commander. A companion who shares a name with a player, or who is already in the warband, cannot be picked.</p>${group('Companion', 'band-mate', v.mates)}${v.mateNote ? `<p class="muted waiting-note">${esc(v.mateNote)}</p>` : ''}` : `<p class="muted">With ${v.n} players you bring a commander and no companion.</p>`}</div>`
      : '';
  return `<section class="screen narrow"><h2>${esc(v.title)}</h2>
    <p>${esc(v.intro)}</p>
    ${mission}
    ${names}
    ${mine}
    <p class="muted">A co-op win gives experience, the gear the enemy drops and one piece of warband spoils that no solo battle gives. The enemy musters stronger for a larger warband.</p>
    ${v.msg ? `<p class="warn-line" role="status">${esc(v.msg)}</p>` : ''}
    ${!v.ok && v.need ? `<p class="muted" role="status">${esc(v.need)}</p>` : ''}
    <div class="row" style="margin-top:14px"><button class="primary" data-action="band-go" ${v.ok ? '' : 'disabled'}>${esc(v.go)}</button><button data-action="post">Back</button></div>
  </section>`;
}

export interface SeatLine {
  name: string;
  me: boolean;
  /** Muster: whether the player has joined. Waiting: whether the seat has sealed. */
  state: 'joined' | 'open' | 'sealed' | 'waiting' | 'fallen';
  calling?: string;
  /** The seat's commander as a small face, already rendered. */
  face?: string;
}

const STATE_WORDS: Record<SeatLine['state'], string> = { joined: 'Joined', open: 'Not here yet', sealed: 'Sealed', waiting: 'Waiting', fallen: 'Fallen, no orders needed' };

/** Names as a sentence would list them: one, one and two, or one, two and three. */
export function nameList(names: readonly string[]): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const noteLine = (note: string | undefined): string => (note ? `<p class="notice" role="status">${esc(note)}</p>` : '');

function seatList(seats: SeatLine[]): string {
  return `<ul class="band-seats" aria-label="The warband">${seats
    .map(
      (s) =>
        `<li class="${s.state}"><span class="band-who">${s.face ?? ''}<span class="who"><strong>${esc(s.name)}</strong>${s.me ? ' (you)' : ''}${s.calling ? `<span class="muted"> ${esc(s.calling)}</span>` : ''}</span></span><span class="band-state">${esc(STATE_WORDS[s.state])}</span></li>`,
    )
    .join('')}</ul>`;
}

/** The muster: who has joined, who has not, and the link to post. */
export function viewBandMuster(v: { mission: string; difficulty: string; seats: SeatLine[]; share: string; note?: string | undefined }): string {
  const open = v.seats.filter((s) => s.state === 'open');
  const last = open.length === 1 ? open[0]!.name : '';
  return `<section class="screen narrow"><h2>The warband musters</h2>
    ${noteLine(v.note)}
    <p><strong>${esc(v.mission)}</strong>, on ${esc(v.difficulty)}. ${last ? `Only ${esc(last)} is still to join.` : `${open.length} players are still to join.`} The battle begins when everyone has joined.</p>
    <p>${last ? `When ${esc(last)} joins, ${esc(last)} posts a new link. Open that link and the battle starts on this device.` : 'Each player who joins posts a new link. Open the newest link in the chat to see who has joined.'}</p>
    <div class="panel"><h3>Who has joined</h3>${seatList(v.seats)}</div>
    ${v.share}
    <p class="muted">Anyone who opens this link takes a seat. Each link carries the whole game, so a later link from any player brings you up to date.</p>
    <div class="row" style="margin-top:14px"><button data-action="post">Open a link or a code</button><button data-action="menu">Leave for now</button></div>
  </section>`;
}

/** After sealing: each seat as sealed or waiting, and the link to post. */
export function viewBandWait(v: { mission: string; turn: number; maxTurns: number; seats: SeatLine[]; share: string; mineSealed: boolean; fallen?: boolean; note?: string | undefined; watch?: string | undefined }): string {
  const waiting = v.seats.filter((s) => s.state === 'waiting').map((s) => s.name);
  return `<section class="screen narrow"><h2>${v.mineSealed ? 'Your orders are sealed' : v.fallen ? 'Your commander has fallen' : 'The warband waits'}</h2>
    ${noteLine(v.note)}
    <p><strong>${esc(v.mission)}</strong>, turn ${v.turn} of ${v.maxTurns}. ${waiting.length ? `Waiting for ${esc(nameList(waiting))}.` : 'Everyone has sealed.'}</p>
    <p>${v.fallen ? 'You have no orders to give, and the battle goes on without you. Open each new link from the group to watch the turns on the map below.' : v.mineSealed ? 'Post the link below to the group now. Then open the next link that arrives. The turn resolves on your screen once it holds the last orders.' : 'Open the newest link from the group to carry on.'} ${waiting.length ? 'A player who has sealed already only needs to post their newest link.' : ''}</p>
    ${v.fallen && v.watch ? v.watch : ''}
    <div class="panel"><h3>The players this turn</h3>${seatList(v.seats)}</div>
    ${v.share}
    <div class="row" style="margin-top:14px"><button data-action="post">Open a link or a code</button><button data-action="menu">Leave for now</button></div>
  </section>`;
}

/**
 * A link this device must post before the others can go on: it took the last seat, or its seal resolved the turn.
 * The same screen serves a player who asked to share the latest from the field.
 */
export function viewBandPost(v: { step: 'joined' | 'resolved' | 'caught' | 'share'; mission: string; turn: number; others: string[]; share: string; mine: boolean }): string {
  const who = nameList(v.others);
  const head = v.step === 'joined' ? 'Everyone is here' : (v.step === 'resolved' || v.step === 'caught') ? `Turn ${v.turn - 1} is fought` : 'Share the latest';
  const why =
    v.step === 'joined'
      ? `You took the last seat, so the battle can begin. ${who} cannot start until they open your link. Post it to the group now.`
      : v.step === 'resolved'
        ? `Your orders were the last, so the turn resolved on this device first. ${who} will not see it until they open your link. Post it to the group now.`
        : v.step === 'caught'
          ? `The link you opened held the last orders, so the turn resolved on this device. The sender may not have it yet. Post your link to the group now so everyone is level.`
          : 'This link carries the whole game so far. A player who was away catches up from this one link.';
  return `<section class="screen narrow"><h2>${esc(head)}</h2>
    <p><strong>${esc(v.mission)}</strong>. ${esc(why)}</p>
    ${v.share}
    <div class="row" style="margin-top:14px"><button class="${v.step === 'share' ? 'primary' : ''}" data-action="band-on">${v.mine ? `Give orders for turn ${v.turn}` : 'Go on'}</button></div>
  </section>`;
}

/** Games this device remembers, for the play by post screen. */
export function viewBandList(games: { id: string; title: string; about: string; done?: boolean }[], active: string | undefined): string {
  if (!games.length) return '';
  return `<div class="panel"><h3>Your warband games</h3>
    <p>This device remembers the games below. A new link for the same game joins what is here. It does not start again.</p>
    <ul class="band-games">${games.map((g) => `<li><span><strong>${esc(g.title)}</strong><br><span class="muted">${esc(g.about)}</span></span><button class="${g.id === active ? 'primary' : ''}" data-action="band-resume" data-id="${esc(g.id)}">${g.done ? "See the ending" : "Resume"}</button></li>`).join('')}</ul></div>`;
}
