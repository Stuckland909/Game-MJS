import { planOrders } from '../core/ai';
import { activeUnits, getUnit, isActive, moveAllowance, pathTo, reachable, seesUnit, terrainAt, unitAt, visibleHexes } from '../core/board';
import { abilitiesOf, ability, chargesLeft, createGame, hitDamage, replay, resolveTurn, RULES_VERSION, template } from '../core/game';
import { distance, fromKey, key } from '../core/hex';
import { battleSaveSchema, type BattleSave, type MissionData } from '../core/schemas';
import { scoreBattle, type ScoreBreakdown } from '../core/score';
import type { Difficulty, Effect, GameState, Order, Unit } from '../core/types';
import chronicler from '../config/chronicler.json';
import personal from '../config/personal.json';
import quotes from '../config/quotes.json';
import { content, getMission, missions } from '../config';
import { renderBoard } from './board';
import { DAMAGE_LABEL, esc, fill, grid, reportLines } from './text';

type Screen = 'dedication' | 'title' | 'briefing' | 'battle' | 'debrief' | 'settings' | 'letter';

interface Settings {
  reducedMotion: boolean;
  sound: boolean;
  showThreat: boolean;
  hints: boolean;
}

interface Report {
  turn: number;
  lines: string[];
  opener: string;
}

interface App {
  screen: Screen;
  difficulty: Difficulty;
  mission?: MissionData;
  game?: GameState;
  orders: Map<string, Order>;
  history: Order[][];
  selectedId?: string;
  inspectId?: string;
  abilityChoice: Map<string, string>;
  /** True while the player is picking a hex for a hex-target ability. */
  aiming: boolean;
  report?: Report;
  hintTurnDismissed: number;
  score?: ScoreBreakdown;
  settings: Settings;
}

const STORE = {
  settings: 'mg.settings.v1',
  battle: 'mg.battle.v1',
  seenDedication: 'mg.seenDedication.v1',
  scores: 'mg.scores.v1',
  titles: 'mg.titles.v1',
  letterSeen: 'mg.letterSeen.v1',
  campaignDone: 'mg.campaignDone.v1',
};

const BANNER = '#d4a84b';
const heroName = (): string => (typeof personal.playerName === 'string' && personal.playerName ? personal.playerName : 'Mark');

function load<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function store(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the game still plays */
  }
}

const app: App = {
  screen: 'title',
  difficulty: 'easy',
  orders: new Map(),
  history: [],
  abilityChoice: new Map(),
  aiming: false,
  hintTurnDismissed: 0,
  settings: { reducedMotion: false, sound: false, showThreat: true, hints: true, ...load<Partial<Settings>>(STORE.settings, {}) },
};

let root: HTMLElement;

export function startApp(el: HTMLElement): void {
  root = el;
  app.screen = load<boolean>(STORE.seenDedication, false) ? 'title' : 'dedication';
  root.addEventListener('click', onClick);
  // End-to-end test hook: lets the Playwright test ask the bot which taps to make. Inert without ?e2e.
  if (new URLSearchParams(location.search).has('e2e')) {
    (window as unknown as { __mg: unknown }).__mg = {
      botOrders: (): Order[] => (app.game && app.game.outcome === 'ongoing' ? planOrders(content, app.game, 'player', 'normal', 1) : []),
    };
  }
  root.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('[data-hex],[data-unit]')) {
      e.preventDefault();
      onClick(e);
    }
  });
  render();
}

/* ---------- persistence ---------- */

function saveBattle(): void {
  if (!app.game || !app.mission) return;
  const save: BattleSave = {
    v: 1,
    missionId: app.mission.id,
    seed: app.game.seed,
    difficulty: app.game.difficulty,
    rulesVersion: RULES_VERSION,
    log: app.game.log,
    pending: [...app.orders.values()],
  };
  store(STORE.battle, save);
}

function loadBattle(): BattleSave | undefined {
  const raw = load<unknown>(STORE.battle, undefined);
  if (!raw) return undefined;
  const parsed = battleSaveSchema.safeParse(raw);
  if (!parsed.success || parsed.data.rulesVersion !== RULES_VERSION) return undefined;
  if (!missions.some((m) => m.id === parsed.data.missionId)) return undefined;
  return parsed.data;
}

function resumeBattle(): void {
  const save = loadBattle();
  if (!save) return;
  const mission = getMission(save.missionId);
  const game = replay(mission, content, save.difficulty, save.seed, save.log, { heroName: heroName() });
  if (game.outcome !== 'ongoing') {
    localStorage.removeItem(STORE.battle);
    return;
  }
  app.mission = mission;
  app.game = game;
  app.difficulty = save.difficulty;
  app.orders = new Map((save.pending ?? []).map((o) => [o.unitId, o]));
  app.history = [];
  app.report = undefined;
  app.screen = 'battle';
}

/* ---------- flow ---------- */

function startMission(id: string, difficulty: Difficulty): void {
  const mission = getMission(id);
  app.mission = mission;
  app.difficulty = difficulty;
  const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1;
  app.game = createGame(mission, content, difficulty, seed, { heroName: heroName() });
  app.orders = new Map();
  app.history = [];
  app.abilityChoice = new Map();
  app.selectedId = undefined;
  app.inspectId = undefined;
  app.report = undefined;
  app.hintTurnDismissed = 0;
  app.screen = 'briefing';
}

function pushHistory(): void {
  app.history.push([...app.orders.values()].map((o) => ({ ...o, path: [...o.path] })));
  if (app.history.length > 50) app.history.shift();
}

function seal(): void {
  const game = app.game;
  if (!game || game.outcome !== 'ongoing') return;
  const enemyOrders = planOrders(content, game, 'enemy', game.difficulty);
  const playerOrders = [...app.orders.values()];
  const before = game;
  const result = resolveTurn(content, before, playerOrders, enemyOrders);
  app.game = result.state;
  const vis = visibleHexes(result.state, 'player', (u) => template(content, u).vision);
  const visBefore = visibleHexes(before, 'player', (u) => template(content, u).vision);
  const seen = (id: string): boolean => {
    const u = getUnit(result.state, id) ?? getUnit(before, id);
    if (!u) return false;
    if (u.side === 'player') return true;
    const b = getUnit(before, id);
    return vis.has(key(u.pos)) || (b ? visBefore.has(key(b.pos)) : false);
  };
  const openers = chronicler.reportOpen;
  app.report = {
    turn: before.turn,
    lines: reportLines(content, before, result.state, result.events, seen),
    opener: openers[before.turn % openers.length] ?? '',
  };
  app.orders = new Map();
  app.history = [];
  app.selectedId = undefined;
  app.inspectId = undefined;
  if (result.state.outcome === 'ongoing') saveBattle();
  else {
    localStorage.removeItem(STORE.battle);
    if (app.mission) {
      app.score = scoreBattle(app.mission, result.state);
      recordScore(app.mission, result.state, app.score);
    }
  }
}

function recordScore(mission: MissionData, state: GameState, score: ScoreBreakdown): void {
  if (state.outcome !== 'victory') return;
  const scores = load<unknown[]>(STORE.scores, []);
  scores.push({
    missionId: mission.id,
    difficulty: state.difficulty,
    total: score.total,
    seed: state.seed,
    rulesVersion: state.rulesVersion,
    log: state.log,
    race: 'Human',
    className: 'Wizard',
    specialisation: null,
    level: 1,
    date: new Date().toISOString(),
  });
  store(STORE.scores, scores.slice(-100));
  const titles = load<string[]>(STORE.titles, []);
  if (!titles.includes(mission.honour)) store(STORE.titles, [...titles, mission.honour]);
  if (missions[missions.length - 1]?.id === mission.id) store(STORE.campaignDone, true);
}

/* ---------- order helpers ---------- */

function currentAbility(u: Unit): string | undefined {
  const all = abilitiesOf(content, u);
  const chosen = app.abilityChoice.get(u.id);
  if (chosen && all.some((a) => a.id === chosen)) return chosen;
  return all[0]?.id;
}

function plannedEnd(u: Unit): { q: number; r: number } {
  const o = app.orders.get(u.id);
  const last = o?.path[o.path.length - 1];
  return last ?? u.pos;
}

/** A copy of the state with the player's planned moves applied, for predictions. */
function plannedState(game: GameState): GameState {
  return { ...game, units: game.units.map((u) => (u.side === 'player' && isActive(u) ? { ...u, pos: plannedEnd(u) } : u)) };
}

function effectWords(e: Effect): string {
  switch (e.kind) {
    case 'shield':
      return `shield ${e.amount}`;
    case 'ward':
      return `${e.substance} ward ${e.amount}`;
    case 'dot':
      return `${e.amount} ${DAMAGE_LABEL[e.dtype]} per turn for ${e.turns} turns`;
    case 'dr':
      return `takes ${e.percent}% less damage for ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'taunt':
      return 'taunts nearby enemies';
    case 'stun':
    case 'silence':
    case 'root':
    case 'slow':
    case 'haste':
    case 'stealth':
      return `${e.kind} for ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'rest':
      return `then rests ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'movement':
      return e.mode;
    default:
      return e.kind;
  }
}

function predict(game: GameState, o: Order): { text: string; warn: boolean } {
  const u = getUnit(game, o.unitId);
  if (!u) return { text: '', warn: false };
  const ab = ability(content, u, o.abilityId);
  const moveText = o.path.length ? 'moves' : 'holds position';
  if (!ab) return { text: o.path.length ? 'moves, then braces' : 'braces (takes less damage)', warn: false };
  const planned = plannedState(game);
  const me = getUnit(planned, u.id) ?? u;
  if (ab.target === 'hex') {
    if (!o.targetHex) return { text: `${moveText}. ${ab.name}: tap a hex to aim it`, warn: true };
    const d = distance(me.pos, o.targetHex);
    if (d > ab.range) return { text: `${ab.name} at ${grid(o.targetHex)}: out of reach from there (${d} hexes, range ${ab.range})`, warn: true };
    return { text: `${moveText}, ${ab.name} at ${grid(o.targetHex)}: ${ab.effects.map(effectWords).join('; ')}`, warn: false };
  }
  if (!o.targetId) return { text: `${moveText}. ${ab.name}: choose a target`, warn: true };
  const target = getUnit(game, o.targetId);
  if (!target) return { text: `${moveText}, ${ab.name}`, warn: true };
  const tgt = getUnit(planned, target.id) ?? target;
  const d = distance(me.pos, tgt.pos);
  if (d > ab.range) return { text: `${ab.name} on ${target.name}: out of reach from there (${d} hexes, range ${ab.range})`, warn: true };
  const parts: string[] = [];
  for (const e of ab.effects) {
    if (e.kind === 'damage') {
      const hit = hitDamage(content, planned, me, tgt, e.amount, e.dtype);
      parts.push(`${hit.amount} ${DAMAGE_LABEL[e.dtype]}${hit.flanked ? ', flanked' : ''}${hit.amount >= tgt.hp ? ', would fell it' : ''}`);
    } else if (e.kind === 'heal') parts.push(`heals up to ${Math.min(e.amount, tgt.maxHp - tgt.hp)}`);
    else parts.push(effectWords(e));
  }
  const who = target.id === u.id ? '' : ` on ${target.name}`;
  const caveat = ab.target === 'enemy' ? ' if it stays put' : '';
  return { text: `${moveText}, ${ab.name}${who}: ${parts.join('; ')}${caveat}`, warn: false };
}

function threatHexes(game: GameState, visible: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const e of activeUnits(game, 'enemy')) {
    if (e.decoy || !seesUnit(game, 'player', visible, e)) continue;
    const t = template(content, e);
    const range = Math.max(...t.abilities.filter((a) => a.target === 'enemy').map((a) => a.range), 1);
    const reach = reachable(game, e, moveAllowance(e, t.move));
    for (const node of reach.values()) {
      if (!node.land) continue;
      for (const k of Object.keys(game.map.terrain)) {
        if (distance(node.hex, fromKey(k)) <= range) out.add(k);
      }
    }
  }
  return out;
}

/* ---------- input ---------- */

function onClick(ev: Event): void {
  const el = ev.target instanceof Element ? ev.target : null;
  if (!el) return;
  const actionEl = el.closest<HTMLElement>('[data-action]');
  if (actionEl) {
    handleAction(actionEl.dataset.action ?? '', actionEl.dataset);
    render();
    return;
  }
  const unitEl = el.closest<SVGElement>('[data-unit]');
  const hexEl = el.closest<SVGElement>('[data-hex]');
  if (app.screen === 'battle' && app.game && !app.report && (unitEl || hexEl)) {
    let hexKey = hexEl?.dataset.hex;
    if (unitEl?.dataset.unit) {
      const u = getUnit(app.game, unitEl.dataset.unit);
      if (u) hexKey = key(u.pos);
    }
    if (hexKey) tapHex(hexKey);
    render();
  }
}

function tapHex(k: string): void {
  const game = app.game;
  if (!game) return;
  const h = fromKey(k);
  const vis = visibleHexes(game, 'player', (u) => template(content, u).vision);
  const occupant = unitAt(game, h);
  const u = occupant && seesUnit(game, 'player', vis, occupant) ? occupant : undefined;
  const sel = app.selectedId ? getUnit(game, app.selectedId) : undefined;

  // Aiming a hex ability: the next tap picks the hex.
  if (sel && app.aiming) {
    const aimed = ability(content, sel, currentAbility(sel));
    app.aiming = false;
    if (aimed?.target === 'hex' && terrainAt(game, h)) {
      pushHistory();
      const o = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      app.orders.set(sel.id, { unitId: sel.id, path: o.path, abilityId: aimed.id, targetHex: h });
      return;
    }
  }

  if (!sel) {
    if (u?.side === 'player') app.selectedId = u.id;
    app.inspectId = u?.id;
    return;
  }
  const abId = currentAbility(sel);
  const ab = ability(content, sel, abId);
  const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };

  if (u && u.id === sel.id) {
    pushHistory();
    if (ab?.target === 'self') app.orders.set(sel.id, { ...order, abilityId: ab.id, targetId: sel.id });
    else app.orders.set(sel.id, { ...order, path: [] });
    return;
  }
  if (u && u.side === 'player') {
    if (ab?.target === 'ally') {
      pushHistory();
      app.orders.set(sel.id, { ...order, abilityId: ab.id, targetId: u.id });
    } else {
      app.selectedId = u.id;
      app.inspectId = u.id;
    }
    return;
  }
  if (u && u.side === 'enemy') {
    app.inspectId = u.id;
    const attack = ab?.target === 'enemy' ? ab : abilitiesOf(content, sel).find((a) => a.target === 'enemy' && (sel.cooldowns[a.id] ?? 0) === 0 && chargesLeft(sel, a) > 0);
    if (attack && (sel.cooldowns[attack.id] ?? 0) === 0) {
      pushHistory();
      app.abilityChoice.set(sel.id, attack.id);
      app.orders.set(sel.id, { ...order, abilityId: attack.id, targetId: u.id });
    }
    return;
  }
  const reach = reachable(game, sel, moveAllowance(sel, template(content, sel).move));
  if (reach.get(k)?.land) {
    pushHistory();
    app.orders.set(sel.id, { ...order, path: pathTo(reach, h) });
    return;
  }
  app.selectedId = undefined;
  app.inspectId = undefined;
}

function handleAction(action: string, data: DOMStringMap): void {
  switch (action) {
    case 'dismiss-dedication':
      store(STORE.seenDedication, true);
      app.screen = 'title';
      break;
    case 'show-dedication':
      app.screen = 'dedication';
      break;
    case 'quick-start':
      startMission(missions[0]?.id ?? 'm1-laying-plans', app.difficulty);
      break;
    case 'continue':
      resumeBattle();
      break;
    case 'difficulty':
      if (data.value === 'easy' || data.value === 'normal' || data.value === 'hard') app.difficulty = data.value;
      break;
    case 'begin':
      app.screen = 'battle';
      saveBattle();
      break;
    case 'select-ability': {
      const sel = app.selectedId && app.game ? getUnit(app.game, app.selectedId) : undefined;
      if (!sel || !data.id) break;
      const ab = ability(content, sel, data.id);
      if (!ab || (sel.cooldowns[ab.id] ?? 0) > 0 || chargesLeft(sel, ab) <= 0) break;
      app.abilityChoice.set(sel.id, ab.id);
      const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      pushHistory();
      app.aiming = ab.target === 'hex';
      if (ab.target === 'self') app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id, targetId: sel.id });
      else if (ab.target === 'hex' || ab.target === 'fallen-ally') app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id });
      else {
        const t = order.targetId && app.game ? getUnit(app.game, order.targetId) : undefined;
        const fits = t && ((ab.target === 'enemy' && t.side !== sel.side) || (ab.target === 'ally' && t.side === sel.side));
        app.orders.set(sel.id, fits ? { ...order, abilityId: ab.id } : { unitId: sel.id, path: order.path });
      }
      break;
    }
    case 'target-fallen': {
      const sel = app.selectedId && app.game ? getUnit(app.game, app.selectedId) : undefined;
      const ab = sel ? ability(content, sel, currentAbility(sel)) : undefined;
      if (!sel || !ab || !data.id) break;
      pushHistory();
      const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id, targetId: data.id });
      break;
    }
    case 'hold':
      if (app.selectedId) {
        pushHistory();
        app.orders.delete(app.selectedId);
      }
      break;
    case 'undo': {
      const prev = app.history.pop();
      if (prev) app.orders = new Map(prev.map((o) => [o.unitId, o]));
      break;
    }
    case 'deselect':
      app.selectedId = undefined;
      app.inspectId = undefined;
      break;
    case 'next-unit': {
      const game = app.game;
      if (!game) break;
      const mine = activeUnits(game, 'player');
      const idx = mine.findIndex((u) => u.id === app.selectedId);
      const next = mine[(idx + 1) % mine.length];
      app.selectedId = next?.id;
      app.inspectId = next?.id;
      break;
    }
    case 'seal':
      seal();
      break;
    case 'close-report':
      app.report = undefined;
      if (app.game && app.game.outcome !== 'ongoing') app.screen = 'debrief';
      break;
    case 'dismiss-hint':
      app.hintTurnDismissed = app.game?.turn ?? 0;
      break;
    case 'toggle-threat':
      app.settings.showThreat = !app.settings.showThreat;
      store(STORE.settings, app.settings);
      break;
    case 'menu':
      saveBattle();
      app.screen = 'title';
      break;
    case 'retry':
      if (app.mission) startMission(app.mission.id, app.difficulty);
      break;
    case 'settings':
      app.screen = 'settings';
      break;
    case 'toggle-setting': {
      const k = data.key as keyof Settings | undefined;
      if (k && k in app.settings) {
        app.settings[k] = !app.settings[k];
        store(STORE.settings, app.settings);
      }
      break;
    }
    case 'title':
      app.screen = 'title';
      break;
    case 'letter':
      store(STORE.letterSeen, true);
      app.screen = 'letter';
      break;
  }
}

/* ---------- views ---------- */

function render(): void {
  document.documentElement.classList.toggle('reduce-motion', app.settings.reducedMotion);
  let html = '';
  switch (app.screen) {
    case 'dedication':
      html = viewDedication();
      break;
    case 'title':
      html = viewTitle();
      break;
    case 'settings':
      html = viewSettings();
      break;
    case 'briefing':
      html = viewBriefing();
      break;
    case 'battle':
      html = viewBattle();
      break;
    case 'debrief':
      html = viewDebrief();
      break;
    case 'letter':
      html = viewLetter();
      break;
  }
  root.innerHTML = html;
}

function missingMarker(what: string): string {
  return `<p class="missing" role="note">[Waiting for Matt: ${esc(what)}]</p>`;
}

function crest(): string {
  return `<svg class="crest" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 92,28 92,72 50,96 8,72 8,28" fill="#132a3e" stroke="#d4a84b" stroke-width="4"/><polygon points="50,20 56,42 78,42 60,55 67,77 50,64 33,77 40,55 22,42 44,42" fill="#d4a84b"/></svg>`;
}

function viewDedication(): string {
  const text: unknown = personal.dedication;
  return `<section class="screen"><div class="dispatch">
    <p class="chapter">A dedication</p>
    <h1>For ${esc(heroName())}</h1>
    ${typeof text === 'string' && text.trim() ? text.split('\n').map((p) => `<p>${esc(p)}</p>`).join('') : missingMarker('the dedication text')}
    <p class="speaker">From ${esc(personal.from)}</p>
    <button class="primary" data-action="dismiss-dedication">Continue</button>
  </div></section>`;
}

function viewTitle(): string {
  const save = loadBattle();
  const titles = load<string[]>(STORE.titles, []);
  const diffBtn = (d: Difficulty, label: string): string => `<button class="small" data-action="difficulty" data-value="${d}" aria-pressed="${app.difficulty === d}">${label}</button>`;
  return `<section class="screen title-screen">
    ${crest()}
    <h1>Mark's Gambit</h1>
    <p class="muted">Seal your orders. Read the report. Outthink the field.</p>
    ${titles.length ? `<p>${esc(heroName())} ${esc(titles.join(', '))}</p>` : ''}
    <div class="stack">
      ${save ? `<button class="primary" data-action="continue">Continue battle</button>` : ''}
      <button class="${save ? '' : 'primary'}" data-action="quick-start">Quick start: ${esc(heroName())} the Wizard</button>
      <div><p class="muted" style="margin:6px 0">Difficulty</p><div class="row" style="justify-content:center">${diffBtn('easy', 'Easy')}${diffBtn('normal', 'Normal')}${diffBtn('hard', 'Hard')}</div></div>
      <button class="ghost" data-action="settings">Settings</button>
      <button class="ghost" data-action="show-dedication">Dedication</button>
      ${load<boolean>(STORE.campaignDone, false) ? `<button class="ghost" data-action="letter">Your letter from ${esc(personal.from)}</button>` : ''}
    </div>
    <p class="muted" style="margin-top:28px;font-size:16px">More missions, classes and the character creator are coming in the next expansion.</p>
  </section>`;
}

function viewSettings(): string {
  const toggle = (k: keyof Settings, label: string): string =>
    `<button data-action="toggle-setting" data-key="${k}" aria-pressed="${app.settings[k]}">${esc(label)}: ${app.settings[k] ? 'On' : 'Off'}</button>`;
  return `<section class="screen title-screen"><h2>Settings</h2><div class="stack">
    ${toggle('reducedMotion', 'Reduced motion')}
    ${toggle('hints', "The Chronicler's hints")}
    ${toggle('showThreat', 'Show enemy reach')}
    ${toggle('sound', 'Sound (coming soon)')}
    <button class="primary" data-action="title">Back</button>
  </div></section>`;
}

function postmark(): string {
  return `<svg class="postmark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="#7a4f12" stroke-width="3"/><circle cx="50" cy="50" r="34" fill="none" stroke="#7a4f12" stroke-width="1.5"/><text x="50" y="46" text-anchor="middle" font-family="Courier New, monospace" font-size="11" fill="#7a4f12">FIELD POST</text><text x="50" y="62" text-anchor="middle" font-family="Courier New, monospace" font-size="10" fill="#7a4f12">SEALED</text></svg>`;
}

function envelope(): string {
  return `<svg class="envelope" viewBox="0 0 72 48" aria-hidden="true"><rect x="1" y="1" width="70" height="46" rx="3" fill="#e8d9b8" stroke="#7a4f12" stroke-width="2"/><polyline points="1,1 36,28 71,1" fill="none" stroke="#7a4f12" stroke-width="2"/><circle cx="36" cy="28" r="6" fill="#8b1d12"/></svg>`;
}

function quoteFor(m: MissionData): string {
  const q = m.quoteId ? (quotes.quotes as Record<string, { text: string; chapter: string; verse: number } | undefined>)[m.quoteId] : undefined;
  return q ? `<p class="quote">"${esc(q.text)}"<br><span class="speaker">${esc(quotes.source)}, ${esc(q.chapter)}.${q.verse}</span></p>` : '';
}

function viewBriefing(): string {
  const m = app.mission;
  if (!m) return viewTitle();
  const vars = { name: heroName(), title: 'Wizard' };
  return `<section class="screen"><div class="dispatch">
    ${postmark()}${envelope()}
    <p class="chapter">Dispatch. Chapter ${esc(m.chapter)}: ${esc(m.chapterTitle)}</p>
    <h1>${esc(m.title)}</h1>
    <p class="principle">${esc(m.principle)}</p>
    ${quoteFor(m)}
    <p class="speaker">The Chronicler writes:</p>
    ${m.briefing.map((l) => `<p>${esc(fill(l, vars))}</p>`).join('')}
    <p>${esc(fill(chronicler.missionStart[0] ?? '', vars))}</p>
    <h3>Orders</h3>
    <ul>${m.objectives.map((o) => `<li>${esc(o.text)}${o.optional ? ' <em>(optional)</em>' : ''}</li>`).join('')}</ul>
    <p class="muted" style="color:#6b5330">Difficulty: ${esc(app.difficulty)}.</p>
    <div class="row"><button class="primary" data-action="begin">Take command</button><button data-action="title">Back</button></div>
  </div></section>`;
}

function viewUnitCard(game: GameState, u: Unit): string {
  const t = template(content, u);
  const isMine = u.side === 'player';
  const chosen = isMine ? currentAbility(u) : undefined;
  const statuses = u.statuses.filter((s) => s.kind !== 'braced');
  return `<div class="unit-card">
    <h3>${esc(isMine ? u.name : `Enemy ${u.name}`)}${u.isHero ? ' <span class="muted">(hero)</span>' : ''}</h3>
    <div class="stats">${esc(t.title)} · ${esc(t.role)} · HP ${u.hp}/${u.maxHp} · move ${t.move} · initiative ${t.initiative} · armour ${Math.round(t.defence * 100)}% · morale ${u.morale}/10</div>
    <div class="hpbar ${isMine ? '' : 'enemy'}"><span style="width:${Math.round((100 * u.hp) / u.maxHp)}%"></span></div>
    ${statuses.length ? `<div class="tags">${statuses.map((s) => `<span class="tag">${esc(s.kind)}${s.amount ? ` ${s.amount}` : ''} · ${s.turns} turn${s.turns === 1 ? '' : 's'}</span>`).join('')}</div>` : ''}
    <div class="abilities">
      ${(u.decoy ? [] : abilitiesOf(content, u))
        .map((a) => {
          const cd = u.cooldowns[a.id] ?? 0;
          const left = chargesLeft(u, a);
          const spent = left <= 0;
          const label = `${a.name}${a.cooldown ? ` (cooldown ${a.cooldown})` : ''}${a.charges !== undefined ? ` (${Math.max(0, left)} use${left === 1 ? '' : 's'} left)` : ''}${a.id.startsWith('item:') ? ' (item)' : ''}`;
          const reach = a.target === 'self' ? '' : ` Range ${a.range}.`;
          return isMine
            ? `<button class="small ability" data-action="select-ability" data-id="${esc(a.id)}" aria-pressed="${chosen === a.id}" ${cd || spent ? 'disabled' : ''}><span>${esc(label)}<br><span class="muted" style="font-size:15px">${esc(a.desc)}${reach}</span></span><span class="cd">${spent ? 'spent' : cd ? `ready in ${cd}` : 'ready'}</span></button>`
            : `<div class="tag" style="border-radius:8px">${esc(label)}: ${esc(a.desc)}${reach}${cd ? ` Ready in ${cd}.` : ''}</div>`;
        })
        .join('')}
    </div>
    ${isMine && app.aiming && app.selectedId === u.id ? `<p class="pred" role="status">Tap a hex on the map to aim.</p>` : ''}
    ${isMine ? fallenPicker(game, u) : ''}
    ${isMine ? `<div class="row" style="margin-top:8px"><button class="small" data-action="hold">Hold and brace</button><button class="small" data-action="next-unit">Next unit</button><button class="small ghost" data-action="deselect">Close</button></div>` : ''}
  </div>`;
}

function fallenPicker(game: GameState, u: Unit): string {
  const ab = ability(content, u, currentAbility(u));
  if (ab?.target !== 'fallen-ally') return '';
  const fallen = game.units.filter((x) => x.side === 'player' && x.state === 'fallen' && !x.summonerId);
  if (!fallen.length) return `<p class="muted">No fallen ally to raise.</p>`;
  return `<div class="row">${fallen.map((f) => `<button class="small" data-action="target-fallen" data-id="${esc(f.id)}">Raise ${esc(f.name)}</button>`).join('')}</div>`;
}

function viewBattle(): string {
  const game = app.game;
  const m = app.mission;
  if (!game || !m) return viewTitle();
  const visible = visibleHexes(game, 'player', (u) => template(content, u).vision);
  const sel = app.selectedId ? getUnit(game, app.selectedId) : undefined;
  let reach: Set<string> | undefined;
  let targets: Set<string> | undefined;
  if (sel && isActive(sel)) {
    reach = new Set(
      [...reachable(game, sel, moveAllowance(sel, template(content, sel).move)).entries()].filter(([k, node]) => node.land && k !== key(sel.pos)).map(([k]) => k),
    );
    const ab = ability(content, sel, currentAbility(sel));
    const end = plannedEnd(sel);
    targets = new Set(
      activeUnits(game)
        .filter((x) => (ab?.target === 'ally' ? x.side === 'player' : ab?.target === 'enemy' ? x.side === 'enemy' && seesUnit(game, 'player', visible, x) : false))
        .filter((x) => ab && distance(end, x.pos) <= ab.range)
        .map((x) => x.id),
    );
  }
  const board = renderBoard(content, game, {
    visible,
    selectedId: app.selectedId,
    reach,
    targets,
    threat: app.settings.showThreat ? threatHexes(game, visible) : undefined,
    orders: app.orders,
    banner: BANNER,
    showThreat: app.settings.showThreat,
  });

  const hintLines = app.settings.hints && m.tutorial ? m.tutorial[String(game.turn)] : undefined;
  const hint =
    hintLines && app.hintTurnDismissed !== game.turn
      ? `<div class="chronicler" role="note"><div class="who">The Chronicler</div>${hintLines.map((l) => `<p>${esc(fill(l, { name: heroName() }))}</p>`).join('')}<button class="small" data-action="dismiss-hint">Understood</button></div>`
      : '';

  const inspect = app.inspectId ? getUnit(game, app.inspectId) : undefined;
  const card = inspect && isActive(inspect) ? viewUnitCard(game, inspect) : `<p class="muted">Tap one of your units to give it orders. Units without orders brace.</p>`;

  const mine = activeUnits(game, 'player');
  const ordersList = mine
    .map((u) => {
      const o = app.orders.get(u.id);
      const p = o ? predict(game, o) : { text: 'braces (no order)', warn: false };
      return `<li><strong>${esc(u.name)}</strong>: <span class="${p.warn ? 'warn' : 'pred'}">${esc(p.text)}</span></li>`;
    })
    .join('');

  const report = app.report ? viewReport(game, app.report) : '';
  return `<section class="screen">
    <div class="battle-head">
      <div><h2 style="margin:0">${esc(m.title)}</h2><div class="turn">Turn ${game.turn} of ${game.maxTurns} · ${esc(game.difficulty)}</div></div>
      <div class="row"><button class="small" data-action="toggle-threat" aria-pressed="${app.settings.showThreat}">Enemy reach</button><button class="small ghost" data-action="menu">Menu</button></div>
    </div>
    <div class="battle" style="margin-top:8px">
      <div>
        <div class="board-wrap">${board}</div>
        <div class="legend"><span>Your units: gold, solid edge</span><span>Enemy: red, dashed edge</span><span>Blue: move</span><span>Red shade: enemy reach</span></div>
      </div>
      <div class="stack">
        ${hint}
        <div class="panel">${card}</div>
        <div class="panel">
          <h3>Orders for turn ${game.turn}</h3>
          <ul class="orders-list">${ordersList}</ul>
          <div class="row"><button class="small" data-action="undo" ${app.history.length ? '' : 'disabled'}>Undo</button></div>
          <button class="primary seal" data-action="seal">Seal orders</button>
          <p class="muted" style="font-size:16px;margin-bottom:0">Predictions assume the target stays put. The enemy seals its orders at the same moment.</p>
        </div>
      </div>
    </div>
    ${report}
  </section>`;
}

function viewReport(game: GameState, r: Report): string {
  const done = game.outcome !== 'ongoing';
  return `<div class="overlay" role="dialog" aria-modal="true" aria-label="Turn report"><div class="dispatch report">
    <div class="head"><span>TURN REPORT No. ${r.turn}</span><span>${esc(app.mission?.title ?? '')}</span></div>
    <div>Commander: ${esc(heroName())} the Wizard</div>
    <div class="rule"></div>
    <p><em>${esc(r.opener)}</em></p>
    <ol>${r.lines.map((l) => `<li>${l}</li>`).join('')}</ol>
    <div class="rule"></div>
    <p>Signed, the Chronicler.</p>
    <button class="primary" data-action="close-report">${done ? 'Read the debrief' : `Orders for turn ${game.turn}`}</button>
  </div></div>`;
}

function rating(art: number): string {
  if (art >= 270) return 'Masterly';
  if (art >= 210) return 'Sound';
  if (art >= 140) return 'Fair';
  return 'Rough';
}

function viewDebrief(): string {
  const game = app.game;
  const m = app.mission;
  if (!game || !m) return viewTitle();
  const won = game.outcome === 'victory';
  const s = app.score ?? scoreBattle(m, game);
  const vars = { name: heroName(), title: 'Wizard' };
  const line = !won
    ? chronicler.loss
    : game.stats.playerLosses > 0
      ? chronicler.winCostly
      : game.stats.enemySurrendered > 0
        ? chronicler.winMerciful
        : chronicler.winClean;
  return `<section class="screen"><div class="dispatch">
    ${postmark()}
    <p class="chapter">Debrief. Chapter ${esc(m.chapter)}: ${esc(m.chapterTitle)}</p>
    <h1>${won ? 'Victory' : 'Defeat'}</h1>
    <p>${esc(won ? m.debrief.win : m.debrief.loss)}</p>
    <p class="speaker">The Chronicler:</p>
    <p>${esc(fill(line, vars))}</p>
    ${won ? `<p><strong>Title earned:</strong> ${esc(heroName())} ${esc(m.honour)}</p>` : ''}
    <table class="score-table">
      <tr><td>Outcome</td><td>${s.outcome} / 400</td></tr>
      <tr><td>Economy</td><td>${s.economy} / 300</td></tr>
      <tr><td>Art (${esc(m.chapterTitle)}): ${rating(s.art)}</td><td>${s.art} / 300</td></tr>
      <tr><td>Difficulty</td><td>x ${s.multiplier}</td></tr>
      <tr><td><strong>Score</strong></td><td><strong>${s.total}</strong></td></tr>
    </table>
    <p class="muted" style="color:#6b5330">Turns: ${game.turn - 1}. Losses: ${game.stats.playerLosses}. Enemies surrendered: ${game.stats.enemySurrendered}. Attacks that found their mark: ${game.stats.attacksLanded} of ${game.stats.attacksOrdered}.</p>
    ${won && isLastMission(m) ? `<p class="speaker">The Chronicler:</p><p>${esc(fill(chronicler.letterHandover, vars))}</p><div class="row"><button class="primary" data-action="letter">Open the letter</button></div>` : ''}
    <div class="row" style="margin-top:10px"><button class="${won && isLastMission(m) ? '' : 'primary'}" data-action="retry">Fight it again</button><button data-action="title">Main menu</button></div>
  </div></section>`;
}

function isLastMission(m: MissionData): boolean {
  return missions[missions.length - 1]?.id === m.id;
}

function viewLetter(): string {
  const text: unknown = personal.birthdayLetter;
  return `<section class="screen"><div class="dispatch">
    ${postmark()}${envelope()}
    <p class="chapter">A letter, delivered by the Chronicler</p>
    <p class="speaker">${esc(fill(chronicler.letterIntro, { name: heroName(), from: personal.from }))}</p>
    ${typeof text === 'string' && text.trim() ? text.split('\n').map((p) => `<p style="font-size:20px">${esc(p)}</p>`).join('') : missingMarker('the birthday letter')}
    <div class="row"><button class="primary" data-action="title">Main menu</button></div>
  </div></section>`;
}
