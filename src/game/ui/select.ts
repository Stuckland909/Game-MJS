import { gameData } from '../config';
import { callingSheet } from '../core/calling';
import { classRoles, closedWhy } from '../core/character';
import type { Gender, TierId, ViewId } from '../core/portraits';
import { boardStage, levelSwitch, viewBoard, type Board } from './creator-board';
import { bigButton, dock, icon } from './kit';
import { inHand } from './hand';
import { figureList } from './muster';
import { heroPicture, pathHasLook, pathPaintedFor } from './portrait';
import { esc } from './text';

/**
 * Character select: who the commander will be. Two steps on one board.
 * First the people and the class, on the creator board: peoples at the side, classes along the foot, one whole figure.
 * Then the path and the name. The screen opens on a ready choice, so two taps on the dock start the game.
 * See docs/UI-BRIEF.md and docs/CREATOR-PLAN.md.
 */

export interface SelectView {
  /** The first step picks a people and a class. The second picks a path and a name. */
  step: 'who' | 'path';
  name: string;
  /** The figure of the class picked: its key in the art manifest. */
  look: string;
  raceId: string;
  specId: string | undefined;
  /** The gender the switch shows: the one chosen, or the one of the painting on the stage. */
  gender: Gender;
  /** The level the stage previews. It changes the picture only. */
  tier: TierId;
  /** The side of the figure the stage shows. */
  view: ViewId;
  /** The Chronicler's words for this screen, already escaped. */
  note: string;
  /** Where the back arrow of the first step leads. */
  back: string;
  /** One sentence the board says once, such as why a closed class did not select. */
  said?: string | undefined;
}

export function viewSelect(v: SelectView): string {
  const figures = figureList();
  const f = figures.find((x) => x.look === v.look) ?? figures[0]!;
  const cls = gameData.classes.find((c) => c.id === f.classId)!;
  const race = gameData.races.find((r) => r.id === v.raceId) ?? gameData.races[0]!;
  const title = `${race.name} ${cls.name}`;
  // Each face is the pairing it would make: the chosen people in that class, or that people in the chosen class.
  const who = (raceId: string, x = f) => ({ name: v.name || 'Your commander', raceId, classId: x.classId, specId: undefined, xp: 0, look: raceId === x.raceId ? x.look : undefined, gender: v.gender });
  const specs = cls.specs ?? [];
  const spec = specs.find((s) => s.id === v.specId && s.available);
  const name = v.name.trim();
  const ready = !!name && (!!spec || !specs.some((s) => s.available));
  // What this commander starts with in hand. The painting cannot change, so a small drawing says it.
  const held = callingSheet(gameData, 'Commander', { raceId: race.id, classId: cls.id, ...(spec ? { specId: spec.id } : {}) });
  const role = spec?.role ?? cls.role ?? 'damage';
  // Step one shows the people and class. Step two shows the path chosen, where that path has a painting of its own.
  const stage = heroPicture(v.step === 'path' ? { ...who(race.id), specId: spec?.id } : who(race.id), v.tier);
  // A path with a painting of its own shows it from level 10.
  const ownLook = !!spec && pathHasLook({ ...who(race.id), specId: spec.id });
  // A path this people has no painting of says so, since this figure will not change.
  const painted = spec && !ownLook ? pathPaintedFor(cls.id, spec.id, race.id) : 'none';
  const article = /^[AEIOU]/.test(race.name) ? 'an' : 'a';
  const elsewhere =
    painted === 'none'
      ? ''
      : painted === 'other'
        ? ` The ${spec?.name ?? ''} look is not painted for ${article} ${race.name} yet. This figure keeps its own painting.`
        : ` The ${spec?.name ?? ''} look is painted for ${article} ${race.name} ${painted === 'f' ? 'woman' : 'man'} so far. This figure keeps its own painting.`;
  if (v.step === 'who') {
    const board: Board = {
      act: 'pick',
      classAction: 'pick-look',
      title,
      raceId: race.id,
      classId: cls.id,
      role: cls.role ?? 'damage',
      roles: classRoles(cls),
      gender: v.gender,
      tier: v.tier,
      view: v.view,
      stage,
      peoples: gameData.races.map((r) => ({ id: r.id, name: r.name, face: heroPicture(who(r.id), 't1'), on: r.id === race.id })),
      classes: figures.map((x) => ({ id: x.look, classId: x.classId, name: gameData.classes.find((c) => c.id === x.classId)?.name ?? '', face: heroPicture(who(race.id, x), 't1'), on: x.look === f.look, closed: closedWhy(race, x.classId) })),
      hand: held ? inHand(held.weapon, held.offhand, { compact: true }) : '',
      said: v.said,
    };
    return `<section class="mg-screen mg-select">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="${esc(v.back)}" aria-label="Back">${icon('back')}</button><h1 class="mg-bar-title">Who will you be?</h1></header>
    <main class="mg-body mg-select-body">${viewBoard(board)}</main>
    ${dock(bigButton('pick-next', 'Next: path and name', title))}
  </section>`;
  }
  const paths = specs
    .map((s) => {
      const on = s.id === spec?.id;
      return `<button class="mg-option${on ? ' is-on' : ''}" data-action="pick-spec" data-id="${esc(s.id)}" aria-pressed="${on}"${s.available ? '' : ' disabled'}><span class="mg-radio"></span><span class="mg-option-words"><span class="mg-option-name">${esc(s.name)}${s.available ? '' : ' <span class="mg-tag">Coming in the next expansion</span>'}</span><span class="mg-option-sub">${esc(s.blurb)}</span></span></button>`;
    })
    .join('');
  const sub = `${title}${spec ? `, ${spec.name} path` : ''}`;
  return `<section class="mg-screen mg-select mg-select--path">
    <header class="mg-bar"><button class="mg-icon-btn" data-action="pick-back" aria-label="Back to people and class">${icon('back')}</button><h1 class="mg-bar-title">Path and name</h1></header>
    <main class="mg-body mg-path-body">
      <div class="mg-path-show"><div class="mg-path-level">${levelSwitch('pick-tier', v.tier)}</div>${boardStage({ act: 'pick', title, classId: cls.id, role, stage, view: v.view }, 'mg-path-stage')}</div>
      <div class="mg-path-form">
        <section class="mg-select-path" id="pick-spec"><p class="mg-label">Path</p><p class="mg-small">You declare it now and take it up at level 10.${ownLook ? ` The ${esc(spec?.name ?? '')} path has a look of its own from then on.` : esc(elsewhere)}</p>${paths}</section>
        <section class="mg-field"><label class="mg-label" for="pick-name">Your name</label>
          <input class="mg-input" id="pick-name" type="text" maxlength="20" autocomplete="given-name" autocapitalize="words" spellcheck="false" value="${esc(v.name)}"></section>
        <div class="mg-select-more">${v.note}<button class="mg-link" data-action="create">Build a commander step by step</button></div>
      </div>
    </main>
    ${dock(bigButton('pick-go', name ? `Begin as ${name}` : 'Type a name to begin', sub, { disabled: !ready }))}
  </section>`;
}
