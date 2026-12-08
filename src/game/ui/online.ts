import { z } from 'zod';
import { kindOf, unpack } from '../core/post';
import { esc } from './text';

/**
 * Stage 3 in the game: the online board and live rooms. All of it sits behind one flag, and the board behind a second. The flag
 * is the server's address, given at build time as VITE_ONLINE_API. With no address the game makes
 * no request, opens no socket and shows a card that says what is coming.
 *
 * Everything the server sends is checked against a schema before it is used, and every string is
 * escaped where it is drawn.
 */
const RAW = String((import.meta.env as Record<string, unknown>).VITE_ONLINE_API ?? '').replace(/\/+$/, '');
/** Only https, or a server on this machine while developing. */
export const ONLINE_API = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(RAW) || /^http:\/\/localhost(:\d+)?$/.test(RAW) ? RAW : '';
export const onlineOn = (): boolean => ONLINE_API !== '';
/**
 * The online board is a second switch: VITE_ONLINE_BOARD=on. The server fights each battle again before it
 * takes a score, and that needs the Workers Paid plan. Live rooms run on the free plan, so the address alone
 * turns on live rooms and leaves the board shut.
 */
const BOARD = String((import.meta.env as Record<string, unknown>).VITE_ONLINE_BOARD ?? '') === 'on';
export const boardOn = (): boolean => onlineOn() && BOARD;

const KEY = 'mg.online.v1';
const FIRST_NAME = /^\p{L}[\p{L}' -]{0,19}$/u;
const ROOM_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

const accountSchema = z.object({ id: z.string().regex(/^[a-f0-9]{32}$/), name: z.string().max(20), token: z.string().max(200), expires: z.number() });
type Account = z.infer<typeof accountSchema>;
const rowSchema = z.object({
  name: z.string().max(20),
  commander: z.string().max(20),
  className: z.string().max(40),
  specialisation: z.string().max(40),
  level: z.number().int().min(1).max(20),
  total: z.number().int().min(0).max(4000),
  simulated: z.boolean(),
  created: z.number(),
});
export type OnlineRow = z.infer<typeof rowSchema>;
const boardSchema = z.object({ ok: z.literal(true), mission: z.string().max(64), difficulty: z.enum(['easy', 'normal', 'hard']), rows: z.array(rowSchema).max(50) });
const registerSchema = z.object({ ok: z.literal(true), id: z.string(), name: z.string(), token: z.string(), expires: z.number() });
const scoreSchema = z.object({ ok: z.literal(true), total: z.number(), best: z.boolean() });
const errorSchema = z.object({ ok: z.literal(false), error: z.string().max(300) });
const seatsSchema = z.object({ t: z.literal('seats'), n: z.number().int().min(0).max(4) });

interface State {
  msg?: string;
  ok?: boolean;
  busy: boolean;
  board?: { title: string; difficulty: string; rows: OnlineRow[] };
  room?: { code: string; seats: number; open: boolean };
  /** The battle and difficulty last asked for, kept so a redraw does not reset the two lists. */
  pick?: { mission: string; difficulty: string };
}
const state: State = { busy: false };
let socket: WebSocket | undefined;
let lastSent = '';
let lastGot = '';
let hooks: { render: () => void; open: (code: string) => void; joined: () => void } = { render: () => undefined, open: () => undefined, joined: () => undefined };

export function initOnline(h: typeof hooks): void {
  hooks = h;
}

function account(): Account | undefined {
  try {
    const parsed = accountSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    return parsed.success && parsed.data.expires > Date.now() ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

const say = (msg: string, ok: boolean): void => {
  state.msg = msg;
  state.ok = ok;
  state.busy = false;
  hooks.render();
};

/** One request. The answer is JSON that still has to pass a schema. A fault becomes a sentence, never a thrown error. */
async function ask<T>(schema: z.ZodType<T>, method: string, path: string, body?: unknown, token?: string): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const r = await fetch(ONLINE_API + path, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    const json: unknown = await r.json();
    const good = schema.safeParse(json);
    if (r.ok && good.success) return { ok: true, data: good.data };
    const bad = errorSchema.safeParse(json);
    return { ok: false, error: bad.success ? bad.data.error : 'The server gave an answer this game does not understand.' };
  } catch {
    return { ok: false, error: 'The server could not be reached. Check the connection and try again.' };
  }
}

async function join(name: string): Promise<Account | undefined> {
  const r = await ask(registerSchema, 'POST', '/api/register', { name });
  if (!r.ok) {
    say(r.error, false);
    return undefined;
  }
  const made = accountSchema.safeParse(r.data);
  if (!made.success) {
    say('The server gave an answer this game does not understand.', false);
    return undefined;
  }
  localStorage.setItem(KEY, JSON.stringify(made.data));
  return made.data;
}

function closeRoom(): void {
  const s = socket;
  socket = undefined;
  if (s) s.close(1000);
  delete state.room;
}

function openRoom(code: string, me: Account): void {
  closeRoom();
  // A new room has heard nothing from this device yet.
  lastSent = '';
  lastGot = '';
  const s = new WebSocket(`${ONLINE_API.replace(/^http/, 'ws')}/api/room/${code}?t=${encodeURIComponent(me.token)}`);
  socket = s;
  state.room = { code, seats: 0, open: false };
  s.addEventListener('open', () => {
    if (socket !== s || !state.room) return;
    state.room.open = true;
    say(`Room ${code} is open. Give the code to the other players.`, true);
    // A warband game in hand tells the room where it stands, so players who join later receive it.
    hooks.joined();
  });
  s.addEventListener('message', (e) => {
    if (socket !== s || typeof e.data !== 'string' || e.data.length > 60_000) return;
    if (e.data.startsWith('{')) {
      try {
        const seats = seatsSchema.safeParse(JSON.parse(e.data));
        if (seats.success && state.room) {
          state.room.seats = seats.data.n;
          hooks.render();
        }
      } catch {
        /* not a notice this game knows */
      }
      return;
    }
    // A sealed turn from the other seat. It is opened exactly as a pasted code is, checks and all.
    if (e.data === lastGot || e.data === lastSent) return;
    lastGot = e.data;
    hooks.open(e.data);
  });
  s.addEventListener('close', () => {
    if (socket !== s) return;
    socket = undefined;
    delete state.room;
    say(`Room ${code} has closed. Join it again to carry on. The game itself is safe on this device.`, false);
  });
}

/**
 * Called after every draw with the code now waiting to be sent, if any. A duel or co-op turn goes
 * through the room the moment it is sealed. Scores never go through a room.
 */
export function onlineOffer(code: string | undefined): void {
  if (!code || code === lastSent || !socket || socket.readyState !== WebSocket.OPEN || !state.room || state.room.seats < 2) return;
  const u = unpack(code);
  const kind = u.ok ? kindOf(u.payload) : undefined;
  if (kind !== 'duel' && kind !== 'coop') return;
  lastSent = code;
  socket.send(code);
}

/**
 * Send a warband code to the room, if one is open. A room only relays, so a seat that joins late
 * is given the newest code from each seat. With no room, and with the flag off, nothing is sent.
 */
export function onlineSend(code: string): void {
  if (!onlineOn() || !socket || socket.readyState !== WebSocket.OPEN || !state.room || code === lastSent) return;
  lastSent = code;
  socket.send(code);
}

/** Whether a live room is open now, so that a warband code reaches the other seats without a link. */
export const onlineRoomLive = (): boolean => onlineOn() && !!socket && socket.readyState === WebSocket.OPEN && !!state.room;

export interface OnlineView {
  /** The commander's name, offered as the name on the board. */
  name: string;
  /** The code waiting on the post screen, if any. */
  outCode: string | undefined;
  missions: readonly { id: string; title: string }[];
}

export function onlineAction(action: string, v: OnlineView): void {
  if (!onlineOn() || state.busy) return;
  const me = account();
  const field = (id: string): string => {
    const el = document.getElementById(id);
    return el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el.value : '';
  };
  switch (action) {
    case 'online-join': {
      const name = field('online-name').trim();
      if (!FIRST_NAME.test(name)) return say('Give a first name of 1 to 20 letters.', false);
      state.busy = true;
      void join(name).then((a) => a && say(boardOn() ? `You are on the online board as ${a.name}.` : `You are signed in for live rooms as ${a.name}.`, true));
      break;
    }
    case 'online-leave': {
      if (!me) return;
      state.busy = true;
      closeRoom();
      void ask(z.object({ ok: z.literal(true) }), 'DELETE', '/api/me', undefined, me.token).then((r) => {
        if (r.ok) localStorage.removeItem(KEY);
        say(r.ok ? (boardOn() ? 'Your name and your scores are removed from the online board.' : 'Your name is removed from the server.') : r.error, r.ok);
      });
      break;
    }
    case 'online-send': {
      if (!me || !v.outCode || !boardOn()) return;
      state.busy = true;
      void ask(scoreSchema, 'POST', '/api/scores', { code: v.outCode }, me.token).then((r) =>
        say(r.ok ? `The server fought the battle again and confirmed ${r.data.total}. ${r.data.best ? 'It is your best there and is on the board.' : 'Your best there stands higher, so the board is unchanged.'}` : r.error, r.ok),
      );
      break;
    }
    case 'online-board': {
      if (!boardOn()) return;
      const mission = v.missions.find((m) => m.id === field('online-mission'));
      const difficulty = z.enum(['easy', 'normal', 'hard']).catch('normal').parse(field('online-difficulty'));
      if (!mission) return;
      state.pick = { mission: mission.id, difficulty };
      state.busy = true;
      void ask(boardSchema, 'GET', `/api/board?mission=${encodeURIComponent(mission.id)}&difficulty=${difficulty}`).then((r) => {
        if (r.ok) state.board = { title: mission.title, difficulty, rows: r.data.rows };
        say(r.ok ? '' : r.error, r.ok);
      });
      break;
    }
    case 'online-room-new':
    case 'online-room-join': {
      if (!me) return;
      const typed = field('online-room').trim().toUpperCase();
      const bytes = crypto.getRandomValues(new Uint8Array(6));
      const code = action === 'online-room-new' ? [...bytes].map((b) => ROOM_LETTERS[b % ROOM_LETTERS.length]).join('') : typed;
      if (!ROOM_CODE.test(code)) return say('A room code is six letters and digits.', false);
      openRoom(code, me);
      hooks.render();
      break;
    }
    case 'online-room-leave':
      closeRoom();
      say('You left the room.', true);
      break;
    default:
      break;
  }
}

/** The online panel on the play by post screen. */
export function viewOnline(v: OnlineView): string {
  if (!onlineOn()) {
    return `<div class="panel online soon"><h3>The online board and live rooms</h3><p class="muted">Coming in the next expansion.</p></div>`;
  }
  const me = account();
  const msg = state.msg ? `<p class="${state.ok === false ? 'warn-line' : 'notice'}" role="status">${esc(state.msg)}</p>` : '';
  const dis = state.busy ? 'disabled' : '';
  const kind = ((): string | undefined => {
    const u = v.outCode ? unpack(v.outCode) : undefined;
    return u?.ok ? kindOf(u.payload) : undefined;
  })();
  const board = boardOn();
  const who = me
    ? `<p>${board ? 'You are on the online board as' : 'You are signed in for live rooms as'} <strong>${esc(me.name)}</strong>. <button class="small" data-action="online-leave" ${dis}>${board ? 'Remove my name and scores' : 'Remove my name'}</button></p>`
    : `<p>${board ? 'The online board shows a first name, a commander and a score.' : 'A live room shows a first name to the players in it.'} It asks for nothing else and keeps nothing else.</p>
       <label for="online-name"><strong>First name</strong></label>
       <div class="row"><input id="online-name" class="text-input" type="text" maxlength="20" autocomplete="given-name" value="${esc(FIRST_NAME.test(v.name) ? v.name : '')}"><button class="primary" data-action="online-join" ${dis}>Join</button></div>`;
  const send = board && me && kind === 'score' ? `<p><button class="primary" data-action="online-send" ${dis}>Send the score above to the online board</button> The server fights the battle again before it accepts it.</p>` : '';
  const b = state.board;
  const table = b
    ? `<h4>${esc(b.title)}, ${esc(b.difficulty)}</h4>${
        b.rows.length
          ? `<table class="score-table online-table"><tbody>${b.rows
              .map((r, i) => `<tr><td>${i + 1}. ${esc(r.name)} as ${esc(r.commander)}, ${esc(r.className)} level ${r.level}${r.simulated ? ' (simulated)' : ''}</td><td>${r.total}</td></tr>`)
              .join('')}</tbody></table>`
          : '<p class="muted">No score there yet.</p>'
      }`
    : '';
  const room = state.room;
  const live = !me
    ? ''
    : room
      ? `<p role="status"><strong>Room ${esc(room.code)}.</strong> ${room.open ? `${room.seats} of 4 seats taken.` : 'Opening.'} ${room.seats >= 2 ? 'Each sealed turn now goes to the other players by itself.' : 'Give the code to the other players.'}</p>
         <button class="small" data-action="online-room-leave">Leave the room</button>`
      : `<p>A live room carries each sealed turn of a duel, a shared command or a warband of up to four to the other players by itself, with no link to send.</p>
         <div class="row"><button data-action="online-room-new" ${dis}>Open a room</button><label for="online-room" class="sr-only">Room code</label><input id="online-room" class="text-input" type="text" maxlength="6" size="8" autocapitalize="characters" autocomplete="off" placeholder="Code"><button data-action="online-room-join" ${dis}>Join a room</button></div>`;
  const boardPart = board
    ? `<h4>The online board</h4>
    <div class="row"><label for="online-mission" class="sr-only">Battle</label><select id="online-mission" class="text-input">${v.missions.map((m) => `<option value="${esc(m.id)}"${state.pick?.mission === m.id ? ' selected' : ''}>${esc(m.title)}</option>`).join('')}</select>
      <label for="online-difficulty" class="sr-only">Difficulty</label><select id="online-difficulty" class="text-input">${['easy', 'normal', 'hard'].map((d) => `<option value="${d}"${(state.pick?.difficulty ?? 'normal') === d ? ' selected' : ''}>${d.charAt(0).toUpperCase()}${d.slice(1)}</option>`).join('')}</select>
      <button data-action="online-board" ${dis}>Show</button></div>
    ${table}`
    : '<h4>The online board</h4><p class="muted">Coming in the next expansion.</p>';
  return `<div class="panel online"><h3>Online</h3>
    ${who}${send}${msg}
    ${boardPart}
    ${me ? `<h4>Live room</h4>${live}` : ''}
  </div>`;
}
