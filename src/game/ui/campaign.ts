import type { Profile } from '../core/save';
import type { MissionData } from '../core/schemas';
import { missions } from '../config';
import { esc } from './text';

/**
 * The campaign map: a strategy table laid over an old map. Each mission is a numbered marker
 * on the road, and the same missions are listed underneath in full.
 */
export function viewCampaign(p: Profile | undefined, isOpen: (m: MissionData) => boolean, locked: boolean): string {
  const nextId = missions.find((m) => !p?.wins[m.id])?.id;
  const at = (m: MissionData): [number, number] => m.mapAt ?? [10 + m.order * 11, 50];
  const road = missions.map((m) => at(m).join(',')).join(' ');
  const state = (m: MissionData): 'won' | 'next' | 'open' | 'locked' => (p?.wins[m.id] ? 'won' : !isOpen(m) ? 'locked' : m.id === nextId ? 'next' : 'open');
  const grid = Array.from({ length: 9 }, (_, i) => `<line x1="${(i + 1) * 10}" y1="0" x2="${(i + 1) * 10}" y2="100"/><line x1="0" y1="${(i + 1) * 10}" x2="100" y2="${(i + 1) * 10}"/>`).join('');
  const svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <rect width="100" height="100" fill="#10263a"/>
    <path d="M0 62 C 18 58, 20 40, 34 44 S 52 66, 70 60 S 92 44, 100 48 L100 100 L0 100 Z" fill="#17324a"/>
    <path d="M100 8 C 80 14, 70 30, 52 34 S 30 40, 24 58 S 10 70, 0 66" fill="none" stroke="#2a9d8f" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
    <path d="M24 58 C 30 70, 40 80, 52 100" fill="none" stroke="#2a9d8f" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>
    <g stroke="#5fd4c4" stroke-width="0.15" opacity="0.35">${grid}</g>
    <polyline points="${road}" fill="none" stroke="#d4a84b" stroke-width="0.7" stroke-dasharray="1.6 1.4" stroke-linejoin="round"/>
    <g transform="translate(88 86)" stroke="#d4a84b" stroke-width="0.5" fill="none"><circle r="6"/><path d="M0 -8 L1.6 0 L0 8 L-1.6 0 Z" fill="#d4a84b"/><path d="M-8 0 L8 0"/></g>
  </svg>`;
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
      return `<button class="card ${s === 'next' ? 'primary' : ''}" data-action="mission" data-id="${esc(m.id)}" ${s === 'locked' || locked ? 'disabled' : ''}>
        <span class="card-title">${m.order}. ${esc(m.title)}${won ? ` <span class="pill">best ${won.best}</span>` : ''}${s === 'locked' ? ' <span class="pill">locked</span>' : ''}</span>
        <span class="card-body">Chapter ${esc(m.chapter)}: ${esc(m.chapterTitle)}. ${s === 'locked' ? 'Win the mission before it to open this one.' : esc(m.principle)}${won ? ` Title: ${esc(m.honour)}.` : ''}</span>
      </button>`;
    })
    .join('');
  const wonCount = missions.filter((m) => p?.wins[m.id]).length;
  return `<section class="screen narrow"><h2>The campaign</h2>
    <p>Seven lessons, seven battles. Missions won: ${wonCount} of ${missions.length}.</p>
    ${locked ? `<p class="notice" role="status">A battle is in progress. Finish it, or continue it from the main menu.</p>` : ''}
    <div class="campaign-map">${svg}${pins}</div>
    <div class="stack" style="margin-top:14px">${list}</div>
    <div class="row" style="margin-top:14px"><button data-action="title">Back</button></div>
  </section>`;
}
