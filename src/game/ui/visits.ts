import { z } from 'zod';
import { ONLINE_API, onlineOn } from './online';
import { load, store } from './store';
import { esc } from './text';

/**
 * The visit log. Matt's word of 14 December 2026: "add a visit counter so I can see who played".
 *
 * The game sends one short line to its own server when it is opened, and when a battle begins or ends.
 * A line holds a random number this device made for itself, the first name of the commander in hand, the battle
 * and its level. No address, account, save or code. A setting turns it off, and the tests and a build without a
 * server send nothing. The log is read on a private page, `?visits`, with a key only Matt holds.
 */

const DEVICE = 'mg.device.v1';
const KEY = 'mg.visits.v1';
const SENT = 'mg.visits.sent';
const DEVICE_ID = /^[a-z0-9]{12}$/;
const FIRST_NAME = /^\p{L}[\p{L}' -]{0,19}$/u;
const MISSION_ID = /^[a-z0-9][a-z0-9:-]{1,63}$/;

export type VisitKind = 'open' | 'battle' | 'won' | 'lost';
export type VisitMode = 'campaign' | 'drill' | 'weekly' | 'skirmish' | 'dungeon' | 'together';
export interface VisitInfo {
  name?: string | undefined;
  mission?: string | undefined;
  mode?: VisitMode | undefined;
  level?: number | undefined;
}

/** This device's own random number, made once and kept. It says nothing about the device. */
export function deviceId(): string {
  const kept = load<unknown>(DEVICE, '');
  if (typeof kept === 'string' && DEVICE_ID.test(kept)) return kept;
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const made = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => letters[b % letters.length]).join('');
  store(DEVICE, made);
  return made;
}

/** True when this page load may send lines: a server is set, the player allows it, and it is not a test run. */
export function visitsOn(allowed: boolean): boolean {
  if (!onlineOn() || !allowed) return false;
  const q = new URLSearchParams(location.search);
  return !q.has('e2e') && !q.has('visits');
}

/** The body of one line, with anything that does not fit left out. */
export function visitBody(kind: VisitKind, info: VisitInfo, device: string): Record<string, string | number> {
  const name = info.name?.trim() ?? '';
  return {
    d: device,
    k: kind,
    ...(FIRST_NAME.test(name) ? { n: name } : {}),
    ...(info.mission && MISSION_ID.test(info.mission) ? { m: info.mission } : {}),
    ...(info.mode ? { o: info.mode } : {}),
    ...(info.level && Number.isInteger(info.level) && info.level >= 1 && info.level <= 20 ? { l: info.level } : {}),
  };
}

/**
 * Send one line, once. `once` names the moment, so a battle that renders a hundred times is told once, and a page
 * that reloads mid-battle does not tell it again. Nothing waits on the answer, and a failure is dropped.
 */
export function sendVisit(allowed: boolean, kind: VisitKind, info: VisitInfo, once: string): void {
  if (!visitsOn(allowed)) return;
  try {
    const sent = new Set((sessionStorage.getItem(SENT) ?? '').split('\n').filter(Boolean));
    if (sent.has(once)) return;
    sent.add(once);
    sessionStorage.setItem(SENT, [...sent].slice(-200).join('\n'));
  } catch {
    /* without session storage a line may be sent twice, which is harmless */
  }
  void fetch(`${ONLINE_API}/api/visit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(visitBody(kind, info, deviceId())), keepalive: true, credentials: 'omit' }).catch(() => undefined);
}

const rowSchema = z.object({
  at: z.number(),
  device: z.string().max(20),
  kind: z.enum(['open', 'battle', 'won', 'lost']),
  name: z.string().max(20),
  mission: z.string().max(64),
  mode: z.string().max(20),
  level: z.number().int().min(0).max(20),
});
export type VisitLine = z.infer<typeof rowSchema>;
const replySchema = z.object({ ok: z.literal(true), rows: z.array(rowSchema).max(1000) });

/** Read the log with the key. Every line the server sends is checked before it is shown. */
export async function readVisits(key: string): Promise<{ ok: true; rows: VisitLine[] } | { ok: false; error: string }> {
  if (!onlineOn()) return { ok: false, error: 'This build has no server, so there is no visit log.' };
  try {
    const res = await fetch(`${ONLINE_API}/api/visits`, { headers: { Authorization: `Bearer ${key}` }, credentials: 'omit' });
    const body: unknown = await res.json().catch(() => undefined);
    const good = replySchema.safeParse(body);
    if (good.success) return { ok: true, rows: good.data.rows };
    const said = z.object({ error: z.string().max(200) }).safeParse(body);
    return { ok: false, error: said.success ? said.data.error : `The server answered ${res.status}.` };
  } catch {
    return { ok: false, error: 'The server could not be reached.' };
  }
}

export const savedKey = (): string => {
  const k = load<unknown>(KEY, '');
  return typeof k === 'string' ? k : '';
};
export const keepKey = (k: string): void => store(KEY, k);
export const forgetKey = (): void => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing kept */
  }
};

const WHAT: Record<VisitLine['kind'], string> = { open: 'Opened the game', battle: 'Began', won: 'Won', lost: 'Lost' };
const MODE: Record<string, string> = { drill: 'the drill yard', weekly: 'the weekly dispatch', skirmish: 'a skirmish', dungeon: 'a delve', together: 'a battle together' };

/** One line as words: "Mark, level 4. Won The Ford at Greywater." */
export function visitWords(v: VisitLine, title: (missionId: string) => string | undefined): string {
  const who = v.name ? `${v.name}${v.level ? `, level ${v.level}` : ''}` : 'No commander yet';
  if (v.kind === 'open') return `${who}. ${WHAT.open}.`;
  const battle = (v.mode && v.mode !== 'campaign' ? MODE[v.mode] : undefined) ?? (v.mission ? title(v.mission) : undefined) ?? 'a battle';
  const named = v.mode === 'together' && v.mission && title(v.mission) ? `${battle}, ${title(v.mission)}` : battle;
  return `${who}. ${WHAT[v.kind]} ${named}.`;
}

const dayOf = (at: number): string => new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const timeOf = (at: number): string => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** The private page. The lines are newest first, by day, with each device given a plain number in the order it was first seen. */
export function viewVisits(v: { key: string; rows?: VisitLine[] | undefined; error?: string | undefined; busy?: boolean | undefined; me: string }, title: (missionId: string) => string | undefined): string {
  const rows = v.rows ?? [];
  const order = [...new Set([...rows].reverse().map((r) => r.device))];
  const label = (d: string): string => (d === v.me ? 'This device' : `Device ${order.indexOf(d) + 1}`);
  const devices = order.length;
  const battles = rows.filter((r) => r.kind === 'battle').length;
  const names = [...new Set(rows.map((r) => r.name).filter(Boolean))];
  const days: string[] = [];
  for (const r of rows) if (!days.includes(dayOf(r.at))) days.push(dayOf(r.at));
  const list = days
    .map(
      (day) => `<h2 class="mg-h3">${esc(day)}</h2><ul class="plain visits">${rows
        .filter((r) => dayOf(r.at) === day)
        .map((r) => `<li><span class="visit-time">${esc(timeOf(r.at))}</span> <span class="visit-device">${esc(label(r.device))}</span> ${esc(visitWords(r, title))}</li>`)
        .join('')}</ul>`,
    )
    .join('');
  const summary = v.rows
    ? rows.length
      ? `<p class="mg-p">${devices} ${devices === 1 ? 'device' : 'devices'}, ${battles} ${battles === 1 ? 'battle' : 'battles'} begun${names.length ? `. Commanders: ${esc(names.join(', '))}` : ''}. The newest ${rows.length} lines, kept for 90 days.</p>`
      : '<p class="mg-p">No one has opened the game since the log began.</p>'
    : '';
  return `<section class="screen visits-page"><div class="panel">
    <h1>Who played</h1>
    <p class="mg-p">The game tells its server when it is opened, and when a battle begins or ends: the commander's first name, the battle and a random number for the device. Nothing else.</p>
    <form data-visits-form>
      <label for="visits-key">Visits key</label>
      <input id="visits-key" class="text-input" name="key" type="password" autocomplete="current-password" maxlength="200" value="${esc(v.key)}" required>
      <div class="row wrap"><button class="primary" type="submit"${v.busy ? ' disabled' : ''}>${v.busy ? 'Reading the log' : 'Show who played'}</button>${v.key ? '<button type="button" data-visits-forget>Forget the key on this device</button>' : ''}</div>
    </form>
    ${v.error ? `<p class="warn-line" role="status">${esc(v.error)}</p>` : ''}
    ${summary}
    ${list}
    <p><a href="./">Back to the game</a></p>
  </div></section>`;
}
