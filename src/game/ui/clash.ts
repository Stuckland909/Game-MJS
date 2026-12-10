import type { ClashChoice, Exchange } from '../core/clash';
import type { AbilityDef, Role, Shape, StatusKind, Terrain } from '../core/types';
import { fieldArt, foeArt, handsArt , type HandStyle } from './art';
import { esc } from './text';

/**
 * The first-person clash: the field through the commander's eyes. The scene is a drawing of
 * what the rules already know. It decides nothing and holds no timing: every exchange waits
 * for a choice.
 */
export interface ClashFigure {
  name: string;
  title: string;
  /** The unit's kind, which picks its painting. */
  kind: string;
  hp: number;
  maxHp: number;
  role: Role;
  shape: Shape;
  boss: boolean;
  down: boolean;
  /** Hexes between the two. One is toe to toe. */
  distance: number;
  statuses: StatusKind[];
}

/** An enemy within reach, as its frame shows it. */
export interface ClashTarget {
  id: string;
  name: string;
  kind: string;
  role: Role;
  boss: boolean;
  hp: number;
  maxHp: number;
  distance: number;
  /** Its taunt holds the commander. */
  taunts: boolean;
  /** It is the enemy in front. */
  on: boolean;
}

/** One of the commander's side, as its frame shows it. */
export interface ClashFriend {
  id: string;
  name: string;
  /** The commander themselves. */
  you: boolean;
  hp: number;
  maxHp: number;
  distance: number;
  /** Aid goes to this one. */
  on: boolean;
  /** The small picture, already made safe. */
  face: string;
}

export interface ClashScene {
  missionTitle: string;
  turn: number;
  maxTurns: number;
  hero: { name: string; hp: number; maxHp: number; down: boolean; statuses: StatusKind[]; caster: boolean; /** Which painted hands to show. Without it, a caster shows a staff and anyone else a sword. */ hands?: HandStyle | 'none' };
  foe: ClashFigure;
  banner: string;
  /** The ground under the foe. */
  terrain: Terrain | undefined;
  /** Other enemies in sight, drawn far off. */
  others: number;
  choices: (ClashChoice & { damage?: number; /** HP an aid would give back to the friend. Present when the ability heals. */ heal?: number })[];
  /** The commander's side, the commander first, when they have aid to give. Otherwise empty. */
  friends: ClashFriend[];
  /** The friend aid goes to. */
  friend: { name: string; you: boolean };
  /** The name of the friend the last exchange's aid went to. */
  lastFriend?: string;
  /** Every enemy within the commander's reach, the one in front among them. The player may turn to any of them. */
  targets: ClashTarget[];
  /** The ability chosen on the action bar. An empty id is "hold your ground". */
  slot?: string;
  /** The player has just chosen a slot, so its words come before the last exchange. */
  reading?: boolean;
  last?: Exchange;
  /** The name of the enemy the last exchange was fought against. */
  lastName?: string;
  /** The last exchange has just happened, so the strike is shown once. */
  fresh?: boolean;
  /** The two can still trade blows. */
  facing: boolean;
  /** The battle is decided. */
  over: boolean;
  /** Another enemy within reach, when this one is done with. */
  next?: { id: string; name: string };
  /** The full turn report, already made safe. */
  reportLines?: string[];
  /** The commander is stunned and can only stand. */
  stunned: boolean;
  /** The name of the enemy a taunt pulled the last blow onto. */
  pulledName?: string;
  /** Another enemy's taunt holds the commander: strikes within its reach go to it, not to the foe in front. */
  tauntedBy?: string;
}

const STATUS_WORD: Partial<Record<StatusKind, string>> = {
  dot: 'burning or bleeding',
  shield: 'shielded',
  ward: 'warded',
  dr: 'guarded',
  taunt: 'taunted',
  stun: 'stunned',
  silence: 'silenced',
  root: 'rooted',
  slow: 'slowed',
  haste: 'hastened',
  stealth: 'hidden',
};

/** The painted hands for the commander, or nothing in a changed shape, which has paws and no staff. */
export function clashHands(hero: ClashScene['hero']): string | undefined {
  if (hero.hands === 'none' || hero.statuses.includes('transform')) return undefined;
  return handsArt(hero.hands ?? hero.caster);
}

const words = (kinds: readonly StatusKind[]): string =>
  [...new Set(kinds.map((k) => STATUS_WORD[k]).filter((w): w is string => !!w))].join(', ');

/** How tall the figure stands, and where its feet are, by distance. Shares of the scene's height. */
const STAND: Record<number, { h: number; feet: number }> = { 1: { h: 0.6, feet: 0.1 }, 2: { h: 0.47, feet: 0.22 }, 3: { h: 0.4, feet: 0.29 }, 4: { h: 0.32, feet: 0.34 } };
/** The name plaque covers the top of the scene. No figure's head may rise past this share of the scene height. */
const HEADROOM = 0.77;
/** A fallen enemy lies at least this high in the scene, clear of the commander's own hands. */
const FALLEN_FEET = 0.2;

/** Where an enemy figure stands: its height and the height of its feet, both as shares of the scene. */
export function stance(distance: number, size: number, lift: number, down: boolean): { h: number; feet: number } {
  const stand = STAND[Math.max(1, Math.min(4, distance))]!;
  const feet = down ? Math.max(stand.feet, FALLEN_FEET) : stand.feet + lift * (stand.h / 0.6);
  return { h: Math.min(stand.h * size, HEADROOM - feet), feet };
}

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;

function gauge(cls: string, hp: number, maxHp: number): string {
  const share = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  return `<span class="clash-gauge ${cls}${share <= 0.3 ? ' low' : ''}"><i style="width:${pct(share)}"></i></span>`;
}

/**
 * The scene, in painted layers: the field, the enemy at its distance, the strike, and the
 * commander's own hands. It is a picture of what the rules already know. The words beside it
 * say the same thing for a reader who cannot see it.
 */
function scenePicture(s: ClashScene): string {
  const field = fieldArt(s.terrain);
  const art = foeArt(s.foe.kind, s.foe.role, s.foe.boss);
  const hands = clashHands(s.hero);
  const { h, feet } = stance(s.foe.distance, art?.size ?? 1, art?.lift ?? 0, s.foe.down);
  const x = s.fresh ? s.last : undefined;
  const dealt = x && x.dealt > 0 ? x.dealt : 0;
  const pulled = x && x.pulled ? x.pulled : 0;
  const hurt = x ? x.taken + x.takenElsewhere : 0;
  const healed = x && x.healed > 0 ? x.healed : 0;
  const label = `The view from ${s.hero.name}'s eyes. ${s.foe.down ? `${s.foe.name} is down.` : `Enemy ${s.foe.name} stands ${s.foe.distance <= 1 ? 'toe to toe' : `${s.foe.distance} hexes off`} with ${s.foe.hp} of ${s.foe.maxHp} HP.`}`;
  const cls = ['clash-scene', `field-${field.key}`, `far-${Math.max(1, Math.min(4, s.foe.distance))}`, s.hero.caster ? 'caster' : 'blade', dealt ? 'dealt' : '', hurt ? 'struck' : '', x?.foeFell ? 'felled' : ''].filter(Boolean).join(' ');
  const motes = Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + ((i * 37) % 86)}%;animation-delay:-${(i * 1.7).toFixed(1)}s;animation-duration:${9 + (i % 4) * 2}s"></i>`).join('');
  const strike = dealt
    ? s.hero.caster
      ? `<svg class="clash-strike spell" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="18"/></svg>`
      : `<svg class="clash-strike" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none"><path d="M88,8 Q52,40 10,92"/><path d="M92,14 Q58,44 16,94"/></svg>`
    : '';
  return `<div class="${cls}" role="img" aria-label="${esc(label)}">
    ${field.url ? `<img class="clash-bg" src="${field.url}" alt="" draggable="false">` : ''}
    <div class="clash-haze"></div>
    <div class="clash-motes" aria-hidden="true">${motes}</div>
    ${art ? `<div class="clash-foe${s.foe.down ? ' down' : ''}${s.foe.boss ? ' boss' : ''}" style="height:${pct(h)};bottom:${pct(feet)}"><img src="${art.url}" alt="" draggable="false"></div>` : ''}
    ${strike}
    ${dealt ? `<span class="clash-num hit" aria-hidden="true">${dealt}</span>` : ''}
    ${pulled ? `<span class="clash-num hit pulled" aria-hidden="true">${pulled}<small>Landed on ${esc(s.pulledName ?? 'another enemy')}</small></span>` : ''}
    ${hands ? `<img class="clash-hands" src="${hands}" alt="" draggable="false">` : ''}
    <div class="clash-flash" aria-hidden="true"></div>
    ${hurt ? `<span class="clash-num hurt" aria-hidden="true">${hurt}</span>` : ''}
    ${healed ? `<span class="clash-num heal" aria-hidden="true">+${healed}</span>` : ''}
    <div class="clash-plaque" aria-hidden="true">
      <span class="clash-name">${esc(s.foe.name)}</span>
      <span class="clash-title">${esc(s.foe.title)}${s.foe.boss ? ' · boss' : ''}</span>
      ${s.foe.down ? '<span class="clash-fallen">Down</span>' : `${gauge('foe', s.foe.hp, s.foe.maxHp)}<span class="clash-hp">${s.foe.hp} / ${s.foe.maxHp}</span>`}
    </div>
    <div class="clash-chips" aria-hidden="true">
      ${s.foe.down ? '' : `<span>${s.foe.distance <= 1 ? 'Toe to toe' : `${s.foe.distance} hexes off`}</span>`}
      ${s.others > 0 ? `<span>${s.others} more in sight</span>` : ''}
    </div>
    <div class="clash-self" aria-hidden="true"><span>${esc(s.hero.name)}</span>${gauge('self', s.hero.hp, s.hero.maxHp)}<span class="clash-hp">${s.hero.down ? 'down' : `${s.hero.hp} / ${s.hero.maxHp}`}</span></div>
  </div>`;
}

/** What the last exchange did, in plain sentences. */
export function exchangeLines(x: Exchange, foe: string, pulledName?: string, friend = 'your friend'): string[] {
  const out: string[] = [];
  if (x.aid) {
    if (x.aid.lost) out.push(`Your aid did not reach ${friend}.`);
    else if (x.aid.healed > 0) out.push(`You healed ${friend} for ${x.aid.healed}.`);
    if (!x.aid.lost && x.aid.statuses.length && words(x.aid.statuses)) out.push(`${friend} is now ${words(x.aid.statuses)}.`);
    if (!out.length) out.push(`You turned to help ${friend}.`);
  }
  if (x.dealt > 0) out.push(`You struck ${foe} for ${x.dealt}.`);
  else if (x.pulled !== undefined) out.push(`A taunt pulled your blow onto ${pulledName ?? 'another enemy'}${x.pulled ? ` for ${x.pulled}` : ''}.`);
  else if (x.gone) out.push(`Your blow did not land. ${foe} had already ${x.foeFell ? 'fallen' : 'left the fight'}.`);
  else if (x.missed) out.push(`Your blow did not land. ${foe} was out of reach.`);
  if (x.onFoe.length && words(x.onFoe)) out.push(`${foe} is now ${words(x.onFoe)}.`);
  if (x.taken > 0) out.push(`${foe} struck you for ${x.taken}.`);
  if (x.takenElsewhere > 0) out.push(`Others on the field hurt you for ${x.takenElsewhere}.`);
  if (x.healed > 0) out.push(`You got back ${x.healed} HP.`);
  if (x.onHero.length && words(x.onHero)) out.push(`You are now ${words(x.onHero)}.`);
  if (x.foeFell && !x.gone) out.push(`${foe} is down.`);
  else if (x.foeYielded) out.push(`${foe} throws down its arms.`);
  if (x.heroFell) out.push('You are down.');
  if (!out.length) out.push('Neither of you landed a blow.');
  return out;
}

const CLOSED: Record<NonNullable<ClashChoice['closed']>, string> = { stunned: 'stunned', cooldown: 'not ready', spent: 'none left', silenced: 'silenced', range: 'out of reach' };

type Slot = ClashScene['choices'][number];

/** The marks on the action bar. Each is a line drawing, and the ability's name stands under it. */
const GLYPH: Record<string, string> = {
  physical: '<path d="M5 4l9 9M14 13l-2.500 2.500M19 4l-9 9M10 13l2.500 2.500M6.500 15.500l-2 2 2 2 2-2M17.500 15.500l2 2-2 2-2-2"/>',
  fire: '<path d="M12 3c.800 3.200 4.500 5 4.500 9.500a4.500 4.500 0 01-9 0c0-1.800.700-3 1.700-4 .300 1.300 1 2 1.800 2.300C10.500 8.500 11 5.500 12 3z"/>',
  frost: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 6.500l-2-2M12 6.500l2-2M12 17.500l-2 2M12 17.500l2 2"/>',
  arcane: '<path d="M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"/>',
  holy: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>',
  shadow: '<path d="M19 14.500A8 8 0 019.500 5a8 8 0 109.500 9.500z"/>',
  earth: '<path d="M3 19l5.500-9 3.500 5 2.500-3.500L21 19z"/>',
  wind: '<path d="M3 9h10a3 3 0 10-3-3M3 14.500h14a3 3 0 11-3 3M3 11.800h6"/>',
  heal: '<path d="M12 20s-7-4.300-7-9.500a3.800 3.800 0 017-2 3.800 3.800 0 017 2c0 5.200-7 9.500-7 9.500z"/>',
  guard: '<path d="M12 3l7 3v5c0 5-3.200 8.300-7 10-3.800-1.700-7-5-7-10V6l7-3z"/>',
  control: '<path d="M13 2L5 13.500h6L10 22l9-12.500h-6z"/>',
  hold: '<path d="M7 4h10M7 20h10M8 4c0 4 8 4 8 8s-8 4-8 8M16 4c0 4-8 4-8 8s8 4 8 8"/>',
  other: '<path d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900-4.300-4.100 5.900-.800z"/>',
};

/** Which mark an ability carries: its kind of damage, or else what it mainly does. */
export function glyphOf(ab: Pick<AbilityDef, 'effects'>): string {
  for (const e of ab.effects) if (e.kind === 'damage' || e.kind === 'dot') return e.dtype;
  const kinds = new Set<string>(ab.effects.map((e) => e.kind));
  if (kinds.has('heal')) return 'heal';
  if (['shield', 'ward', 'dr'].some((k) => kinds.has(k))) return 'guard';
  if (['stun', 'silence', 'root', 'slow', 'taunt'].some((k) => kinds.has(k))) return 'control';
  return 'other';
}

const glyph = (name: string): string =>
  `<svg class="glyph g-${name}" aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GLYPH[name] ?? GLYPH.other}</svg>`;

const turns = (n: number): string => `${n} turn${n === 1 ? '' : 's'}`;

/** What a slot will do or why it is closed, in a few words. */
function slotNote(c: Slot, friend: ClashScene['friend']): string {
  const whom = friend.you ? 'yourself' : friend.name;
  const aid = c.heal ? `about ${c.heal} healing for ${whom}` : c.heal === 0 ? (friend.you ? 'you are at full health' : `${friend.name} is at full health`) : `on ${whom}`;
  const state = !c.open && c.closed ? (c.closed === 'cooldown' ? `ready in ${turns(c.wait)}` : c.closed === 'range' && c.aim === 'aid' ? `${friend.name} is out of reach` : CLOSED[c.closed]) : c.damage ? `about ${c.damage} damage` : c.aim === 'guard' ? 'on yourself' : c.aim === 'aid' ? aid : '';
  const left = c.left !== undefined ? `${c.left} left` : '';
  return [state, left].filter(Boolean).join(', ');
}

/**
 * The action bar: one slot for each ability, and a last one to hold ground. A slot shows a mark,
 * the name, the turns left on its cooldown and the uses left. The first press chooses a slot and
 * the second uses it, so nothing is spent by a slip of the finger.
 */
function actionBar(s: ClashScene): string {
  const slot = (c: Slot, i: number): string => {
    const on = s.slot === c.ability.id;
    const key = i < 9 ? String(i + 1) : '';
    const note = slotNote(c, s.friend);
    const label = `${c.ability.name}${note ? `, ${note}` : ''}. ${on ? (c.open ? 'Chosen. Press again to use it.' : 'Chosen.') : 'Press to read it.'}`;
    const cooling = !c.open && c.closed === 'cooldown';
    const share = cooling ? Math.max(0.08, Math.min(1, c.wait / Math.max(c.ability.cooldown, c.wait, 1))) : 1;
    return `<button class="clash-slot${on ? ' on' : ''}${c.aim === 'strike' ? '' : ' guard'}${c.open ? '' : ' closed'}" data-action="clash-slot" data-id="${esc(c.ability.id)}"${key ? ` data-key="${key}"` : ''} aria-pressed="${on}" aria-label="${esc(label)}">
      ${key ? `<kbd aria-hidden="true">${key}</kbd>` : ''}${glyph(glyphOf(c.ability))}<span class="name">${esc(c.ability.name)}</span>
      ${c.open ? '' : `<span class="cd" style="--cd:${share.toFixed(2)}" aria-hidden="true">${cooling ? `<b>${c.wait}</b>` : ''}</span>`}
      ${c.left !== undefined ? `<span class="left" aria-hidden="true">${c.left}</span>` : ''}</button>`;
  };
  const holding = s.slot === '';
  return `<div class="clash-bar" role="group" aria-label="Your abilities">${s.choices.map(slot).join('')}
    <button class="clash-slot hold${holding ? ' on' : ''}" data-action="clash-slot" data-id="" data-key="0" aria-pressed="${holding}" aria-label="Hold your ground, no action. ${holding ? 'Chosen. Press again to use it.' : 'Press to read it.'}">
      <kbd aria-hidden="true">0</kbd>${glyph('hold')}<span class="name">Hold</span></button>
  </div>`;
}

/** The chosen slot in full: what it does, and the button that uses it. */
function slotCard(s: ClashScene): string {
  const warn = `${s.stunned ? '<p class="warn">You are stunned. You can only hold your ground this turn.</p>' : ''}
    ${s.tauntedBy ? `<p class="warn">${esc(s.tauntedBy)} taunts you. A strike that can reach ${esc(s.tauntedBy)} will go there instead.</p>` : ''}`;
  if (s.slot === '') {
    return `<div class="clash-tip">${warn}<p class="what"><strong>Hold your ground</strong><span class="note">no action</span></p><p class="desc">Brace and let the turn pass.</p>
      <button class="primary clash-use" data-action="clash-pick" data-id="">Hold your ground</button></div>`;
  }
  const c = s.choices.find((x) => x.ability.id === s.slot);
  if (!c) return `<div class="clash-tip">${warn}<p class="desc">Press an ability to read it. Press it again to use it.</p></div>`;
  const note = slotNote(c, s.friend);
  const use = c.open ? (c.aim === 'strike' ? `Use ${c.ability.name} on ${s.foe.name}` : c.aim === 'aid' ? `Use ${c.ability.name} on ${s.friend.you ? 'yourself' : s.friend.name}` : `Use ${c.ability.name}`) : `${c.ability.name}: ${note || 'not ready'}`;
  return `<div class="clash-tip">${warn}<p class="what"><strong>${esc(c.ability.name)}</strong>${note ? `<span class="note">${esc(note)}</span>` : ''}</p><p class="desc">${esc(c.ability.desc)}</p>
    <button class="primary clash-use" data-action="clash-pick" data-id="${esc(c.ability.id)}" ${c.open ? '' : 'disabled'}>${esc(use)}</button></div>`;
}

/** A frame for each enemy within reach. Pressing one turns the commander to face it, and costs no turn. */
function targetFrames(s: ClashScene): string {
  // One enemy in front and no other within reach: there is nobody to turn to.
  if (s.over || !s.targets.some((t) => !t.on)) return '';
  const frame = (t: ClashTarget): string => {
    const on = t.on;
    const art = foeArt(t.kind, t.role, t.boss);
    const where = t.distance <= 1 ? 'toe to toe' : `${t.distance} hexes off`;
    return `<button class="clash-target${on ? ' on' : ''}" data-action="clash-target" data-id="${esc(t.id)}" aria-pressed="${on}">
      <span class="face" aria-hidden="true">${art ? `<img src="${art.url}" alt="" draggable="false">` : ''}</span>
      <strong>${esc(t.name)}</strong>
      <span class="hp">${t.hp} of ${t.maxHp} HP, ${where}</span>
      ${t.taunts ? '<span class="taunts">Taunts you</span>' : ''}
      ${gauge('foe', t.hp, t.maxHp)}</button>`;
  };
  return `<div class="panel clash-reach"><h3>Within your reach</h3><div class="clash-targets" role="group" aria-label="Enemies within your reach">${s.targets.map(frame).join('')}</div>
    <p class="muted">Turning to another enemy costs no turn.</p></div>`;
}

/** A frame for each of the commander's side, the commander first. Pressing one turns the commander's aid to it, and costs no turn. */
function friendFrames(s: ClashScene): string {
  if (s.over || !s.facing || !s.friends.length) return '';
  const frame = (f: ClashFriend): string => {
    const where = f.you ? 'you' : f.distance <= 1 ? 'beside you' : `${f.distance} hexes off`;
    return `<button class="clash-target clash-friend${f.on ? ' on' : ''}" data-action="clash-friend" data-id="${esc(f.id)}" aria-pressed="${f.on}">
      <span class="face" aria-hidden="true">${f.face}</span>
      <strong>${esc(f.name)}</strong>
      <span class="hp">${f.hp} of ${f.maxHp} HP, ${where}</span>
      ${gauge('self', f.hp, f.maxHp)}</button>`;
  };
  return `<div class="panel clash-party"><h3>Your party</h3><div class="clash-targets" role="group" aria-label="Your party">${s.friends.map(frame).join('')}</div>
    <p class="muted">Your heals and shields go to the friend you choose here. Turning to a friend costs no turn.</p></div>`;
}

export function viewClash(s: ClashScene): string {
  const lastName = s.lastName ?? s.foe.name;
  const report = s.reportLines?.length ? `<details class="clash-report"><summary>Read the rest of the field, turn ${s.turn - (s.over ? 0 : 1)}</summary><ol>${s.reportLines.map((l) => `<li>${l}</li>`).join('')}</ol></details>` : '';
  const last = s.last ? `<div class="clash-last"><h3>The last exchange</h3><ul class="clash-log" role="status">${exchangeLines(s.last, lastName, s.pulledName, s.lastFriend).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>${report}</div>` : '';
  let move: string;
  if (s.over) {
    move = `${last}<h3>The battle is decided</h3><button class="primary" data-action="clash-leave">Read the report</button>`;
  } else if (!s.facing) {
    const why = s.foe.down ? `${s.foe.name} is finished.` : `${s.foe.name} is out of your reach.`;
    move = `${last}<h3>The clash is over</h3><p>${esc(why)}</p><div class="row">
      ${s.next ? `<button class="primary" data-action="clash-target" data-id="${esc(s.next.id)}">Face ${esc(s.next.name)}</button>` : ''}
      <button class="${s.next ? 'small' : 'primary'}" data-action="clash-leave">Back to the field</button></div>`;
  } else {
    // The bar never moves. Under it, whatever the player did last comes first: the slot just chosen, or the exchange just fought.
    move = `<h3>Your move</h3>${actionBar(s)}${s.reading ? slotCard(s) + last : last + slotCard(s)}`;
  }
  const foot = s.facing && !s.over
    ? `<p class="muted">Press an ability once to read it, and again to use it. Each choice is one turn. Take as long as you like. Your companions keep the orders you gave them, and their captains order the rest.</p>
      <p class="muted clash-keys">Keys: 1 to 9 choose an ability, and the same key again uses it. 0 holds your ground. Enter uses the chosen ability.${s.targets.length > 1 ? ' T turns to the next enemy.' : ''}${s.friends.length ? ' F turns to the next friend.' : ''}</p>
      <button class="small" data-action="clash-leave">Back to the field</button>`
    : '';
  const heroState = words(s.hero.statuses);
  const foeState = words(s.foe.statuses);
  return `<section class="screen clash">
    <div class="battle-head">
      <div><h2 style="margin:0">Through the commander's eyes</h2><div class="turn">${esc(s.missionTitle)} · Turn ${s.turn} of ${s.maxTurns}</div></div>
    </div>
    <div class="clash-body">
      <div class="clash-view">${scenePicture(s)}</div>
      <div class="stack">
        <p class="clash-turn muted">${esc(s.missionTitle)} · Turn ${s.turn} of ${s.maxTurns}</p>
        <div class="panel clash-move">${move}</div>
        ${friendFrames(s)}
        ${targetFrames(s)}
        <dl class="clash-stats">
          <div><dt>${esc(s.hero.name)}</dt><dd>${s.hero.down ? 'down' : `${s.hero.hp} of ${s.hero.maxHp} HP`}${heroState ? `, ${esc(heroState)}` : ''}</dd></div>
          <div><dt>${esc(s.foe.name)}, ${esc(s.foe.title)}</dt><dd>${s.foe.down ? 'down' : `${s.foe.hp} of ${s.foe.maxHp} HP`}${foeState ? `, ${esc(foeState)}` : ''}</dd></div>
        </dl>
        ${foot}
      </div>
    </div>
  </section>`;
}
