import { campaignBoard, classesOnBoard, missionBoard, type ScoreEntry } from '../core/hall';
import { artManifest, gameData, missions } from '../config';
import { heroPortrait, tierForLevel } from '../core/portraits';
import { pictureCard } from './portrait';
import { esc } from './text';

const className = (id: string): string => gameData.classes.find((c) => c.id === id)?.name ?? id;
const raceName = (id: string): string => gameData.races.find((r) => r.id === id)?.name ?? id;
const specName = (classId: string, id: string | null): string => (id ? (gameData.classes.find((c) => c.id === classId)?.specs?.find((s) => s.id === id)?.name ?? id) : '');

/** The Hall of Commanders: best scores on this device, per mission and for the campaign, filtered by class. */
export function viewHall(scores: readonly ScoreEntry[], filter: string, rulesVersion: number): string {
  const classId = filter === 'all' ? undefined : filter;
  const filters = ['all', ...classesOnBoard(scores)]
    .map((id) => `<button class="small" data-action="hall-filter" data-id="${esc(id)}" aria-pressed="${filter === id}">${esc(id === 'all' ? 'All classes' : className(id))}</button>`)
    .join('');
  const row = (i: number, s: ScoreEntry): string =>
    `<tr><td>${i + 1}</td><td>${pictureCard(heroPortrait(artManifest, gameData.classes, { name: s.name, raceId: s.race, classId: s.className, specId: s.specialisation ?? undefined }, tierForLevel(s.level)), { name: s.name, classId: s.className, cls: 'crop hall-face', caption: '' })}<strong>${esc(s.name)}</strong><br><span class="muted">${esc(raceName(s.race))} ${esc(specName(s.className, s.specialisation))} ${esc(className(s.className))}, level ${s.level}. ${esc(s.difficulty)}.${s.simulated ? ' Simulated.' : ''}${s.shared ? ' By score code.' : ''}${s.rulesVersion !== rulesVersion ? ' <span class="pill">legacy</span>' : ''}</span></td><td class="num">${s.total}</td><td>${
      s.shared || s.rulesVersion !== rulesVersion ? '' : `<button class="small" data-action="hall-share" data-id="${s.seed}|${s.total}|${esc(s.missionId)}" data-name="${esc(s.name)}">Share</button>`
    }</td></tr>`;
  const perMission = missions
    .map((m) => {
      const rows = missionBoard(scores, m.id, classId);
      return `<div class="panel"><h3>${esc(m.title)}</h3>${
        rows.length ? `<table class="hall-table"><tbody>${rows.map((s, i) => row(i, s)).join('')}</tbody></table>` : `<p class="muted">No victory recorded yet.</p>`
      }</div>`;
    })
    .join('');
  const skirmishRows = scores
    .filter((x) => x.missionId.startsWith('skirmish:') && !x.week && (!classId || x.className === classId))
    .sort((x, y) => y.total - x.total || x.date.localeCompare(y.date))
    .slice(0, 5);
  const skirmishes = `<div class="panel"><h3>Skirmishes</h3>${
    skirmishRows.length ? `<table class="hall-table"><tbody>${skirmishRows.map((x, i) => row(i, x)).join('')}</tbody></table>` : `<p class="muted">No skirmish won yet.</p>`
  }</div>`;
  const campaign = campaignBoard(scores, missions.map((m) => m.id), classId);
  const campaignRows = campaign
    .map((c, i) => `<tr><td>${i + 1}</td><td><strong>${esc(c.name)}</strong><br><span class="muted">${esc(className(c.className))}. Missions won across both books: ${c.missions} of ${missions.length}.</span></td><td class="num">${c.total}</td></tr>`)
    .join('');
  return `<section class="screen narrow"><h2>Hall of Commanders</h2>
    <p>The family board on this device. Each score is stored with its sealed orders, so the game can replay it and confirm it. Press Share to send a score to another device.</p>
    <div class="row hall-filters" role="group" aria-label="Filter by class">${filters}</div>
    <div class="panel"><h3>The campaign</h3>${campaign.length ? `<table class="hall-table"><tbody>${campaignRows}</tbody></table>` : `<p class="muted">No victory recorded yet.</p>`}</div>
    ${perMission}
    ${skirmishes}
    <div class="row" style="margin-top:14px"><button class="primary" data-action="title">Back</button><button data-action="post">Open a score code</button><button data-action="dispatch">The Weekly Dispatch</button></div>
  </section>`;
}
