import type { Profile } from '../core/save';
import type { MissionData } from '../core/schemas';
import type { Place, Route, Travel } from '../core/travel';
import { missions } from '../config';
import { esc } from './text';

const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;
const at = (m: MissionData): [number, number] => m.mapAt ?? [10 + m.order * 11, 50];

/** The old map under the strategy table. Extra marks, such as a route, are drawn over the road. */
function mapSvg(extra = ''): string {
  const road = missions.map((m) => at(m).join(',')).join(' ');
  const grid = Array.from({ length: 9 }, (_, i) => `<line x1="${(i + 1) * 10}" y1="0" x2="${(i + 1) * 10}" y2="100"/><line x1="0" y1="${(i + 1) * 10}" x2="100" y2="${(i + 1) * 10}"/>`).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <rect width="100" height="100" fill="#10263a"/>
    <path d="M0 62 C 18 58, 20 40, 34 44 S 52 66, 70 60 S 92 44, 100 48 L100 100 L0 100 Z" fill="#17324a"/>
    <path d="M100 8 C 80 14, 70 30, 52 34 S 30 40, 24 58 S 10 70, 0 66" fill="none" stroke="#2a9d8f" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
    <path d="M24 58 C 30 70, 40 80, 52 100" fill="none" stroke="#2a9d8f" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>
    <g stroke="#5fd4c4" stroke-width="0.15" opacity="0.35">${grid}</g>
    <polyline points="${road}" fill="none" stroke="#d4a84b" stroke-width="0.7" stroke-dasharray="1.6 1.4" stroke-linejoin="round"/>
    ${extra}
    <g transform="translate(88 86)" stroke="#d4a84b" stroke-width="0.5" fill="none"><circle r="6"/><path d="M0 -8 L1.6 0 L0 8 L-1.6 0 Z" fill="#d4a84b"/><path d="M-8 0 L8 0"/></g>
  </svg>`;
}

/** The company's banner, planted where the party stands. */
function camp(place: Place | undefined): string {
  if (!place) return '';
  return `<span class="camp" style="left:${place.at[0]}%;top:${place.at[1]}%" aria-hidden="true"><svg viewBox="0 0 20 24" width="26" height="31"><path d="M4 2 V23" stroke="#f4ecd8" stroke-width="2" stroke-linecap="round"/><path d="M5 3 H18 L14 7.5 L18 12 H5 Z" fill="#c8553d" stroke="#f4ecd8" stroke-width="1"/></svg></span>`;
}

/**
 * The campaign map: a strategy table laid over an old map. Each mission is a numbered marker
 * on the road, and the same missions are listed underneath in full. The banner marks where the
 * party stands. A mission elsewhere is a march away.
 */
export function viewCampaign(
  p: Profile | undefined,
  isOpen: (m: MissionData) => boolean,
  locked: boolean,
  travel: Travel,
  places: readonly Place[],
  routeFor: (m: MissionData) => Route | undefined,
): string {
  const nextId = missions.find((m) => !p?.wins[m.id])?.id;
  const state = (m: MissionData): 'won' | 'next' | 'open' | 'locked' => (p?.wins[m.id] ? 'won' : !isOpen(m) ? 'locked' : m.id === nextId ? 'next' : 'open');
  const here = places.find((x) => x.id === travel.at);
  const svg = mapSvg();
  const pins = missions
    .map((m) => {
      const [x, y] = at(m);
      const s = state(m);
      return `<button class="pin ${s}" style="left:${x}%;top:${y}%" data-action="mission" data-id="${esc(m.id)}" ${s === 'locked' || locked ? 'disabled' : ''} aria-label="${esc(`Mission ${m.order}: ${m.title}. ${s === 'won' ? 'Won.' : s === 'locked' ? 'Locked.' : 'Open.'}`)}"><span class="pin-dot">${s === 'won' ? '✓' : m.order}</span><span class="pin-name">${esc(m.place ?? m.title)}</span></button>`;
    })
    .join('');
  const list = missions
    .map((m) => {
      const s = state(m);
      const won = p?.wins[m.id];
      const r = routeFor(m);
      return `<button class="card ${s === 'next' ? 'primary' : ''}" data-action="mission" data-id="${esc(m.id)}" ${s === 'locked' || locked ? 'disabled' : ''}>
        <span class="card-title">${m.order}. ${esc(m.title)}${won ? ` <span class="pill">best ${won.best}</span>` : ''}${s === 'locked' ? ' <span class="pill">locked</span>' : ''}</span>
        <span class="card-body">Chapter ${esc(m.chapter)}: ${esc(m.chapterTitle)}. ${s === 'locked' ? 'Win the mission before it to open this one.' : esc(m.principle)}${won ? ` Title: ${esc(m.honour)}.` : ''}${s === 'locked' ? '' : m.id === travel.at ? ' The company is camped here.' : r ? ` ${r.leagues} leagues from camp, ${days(r.days)} on the road.` : ''}</span>
      </button>`;
    })
    .join('');
  const wonCount = missions.filter((m) => p?.wins[m.id]).length;
  return `<section class="screen narrow"><h2>The campaign</h2>
    <p>Seven lessons, seven battles. Missions won: ${wonCount} of ${missions.length}.</p>
    ${locked ? `<p class="notice" role="status">A battle is in progress. Finish it, or continue it from the main menu.</p>` : ''}
    ${p && here ? `<p>The company is camped at <strong>${esc(here.name)}</strong>. Days on the road: ${travel.days}.</p>` : ''}
    <div class="campaign-map">${svg}${pins}${p ? camp(here) : ''}</div>
    <div class="stack" style="margin-top:14px">${list}</div>
    <div class="row" style="margin-top:14px"><button data-action="title">Back</button></div>
  </section>`;
}

/** The march: the road from camp to the next field, what it costs in days, and what the mount saves. */
export function viewMarch(route: Route, line: string, canPortal: boolean): string {
  const [x1, y1] = route.from.at;
  const [x2, y2] = route.to.at;
  const svg = mapSvg(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f4ecd8" stroke-width="1.1" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="1.6" fill="#f4ecd8"/><circle cx="${x2}" cy="${y2}" r="2.2" fill="#d4a84b" stroke="#f4ecd8" stroke-width="0.5"/>`);
  const label = (pl: Place, cls: string): string => `<span class="pin-name march-name ${cls}${pl.at[1] > 60 ? ' up' : ''}" style="left:${pl.at[0]}%;top:${pl.at[1]}%">${esc(pl.name)}</span>`;
  const m = route.mount;
  const facts = [
    `On foot: ${days(route.footDays)}.`,
    m ? `With the ${esc(m.name)}: ${days(route.days)}${route.days < route.footDays ? `, ${days(route.footDays - route.days)} saved` : ''}.` : 'No mount in the kit. A mount shortens the road.',
    m ? `Saddlebags: ${route.carry}. Each one carries a healing potion into the battle.` : 'No saddlebags without a mount.',
    route.portal ? 'Portal: open. The company has stood there before.' : canPortal ? 'Portal: closed. A portal opens only to a place the company has visited.' : '',
  ].filter(Boolean);
  return `<section class="screen narrow"><h2>The march</h2>
    <p>From <strong>${esc(route.from.name)}</strong> to <strong>${esc(route.to.name)}</strong>: ${route.leagues} leagues.</p>
    <div class="campaign-map march-map">${svg}${camp(route.from)}${label(route.to, 'to')}</div>
    <div class="chronicler" role="note"><div class="who">The Chronicler</div><p>${esc(line)}</p></div>
    <ul class="march-facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
    <div class="row" style="margin-top:14px">
      <button class="primary" data-action="march-go" data-how="road">March, ${days(route.days)}</button>
      ${route.portal ? `<button data-action="march-go" data-how="portal">Open a portal, no days</button>` : ''}
      <button data-action="campaign">Back to the map</button>
    </div>
  </section>`;
}
