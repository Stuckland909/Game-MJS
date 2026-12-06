import type { ClashChoice, Exchange } from '../core/clash';
import type { Role, Shape, StatusKind, Terrain } from '../core/types';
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
  choices: (ClashChoice & { damage?: number })[];
  last?: Exchange;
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
export function exchangeLines(x: Exchange, foe: string, pulledName?: string): string[] {
  const out: string[] = [];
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

export function viewClash(s: ClashScene): string {
  const last = s.last ? `<ul class="clash-log" role="status">${exchangeLines(s.last, s.foe.name, s.pulledName).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
  const report = s.reportLines?.length ? `<details class="clash-report"><summary>Read the rest of the field, turn ${s.turn - (s.over ? 0 : 1)}</summary><ol>${s.reportLines.map((l) => `<li>${l}</li>`).join('')}</ol></details>` : '';
  const choice = (c: ClashScene['choices'][number]): string => {
    const note = !c.open && c.closed ? (c.closed === 'cooldown' ? `ready in ${c.wait}` : CLOSED[c.closed]) : c.damage ? `about ${c.damage} damage to this foe` : c.aim === 'guard' ? 'on yourself' : '';
    const left = c.left !== undefined ? `, ${c.left} left` : '';
    return `<button class="clash-choice${c.aim === 'guard' ? ' guard' : ''}" data-action="clash-pick" data-id="${esc(c.ability.id)}" ${c.open ? '' : 'disabled'}>
      <strong>${esc(c.ability.name)}</strong><span class="note">${esc(note + left)}</span><span class="desc">${esc(c.ability.desc)}</span></button>`;
  };
  let controls: string;
  if (s.over) {
    controls = `<button class="primary" data-action="clash-leave">Read the report</button>`;
  } else if (!s.facing) {
    const why = s.foe.down ? `${s.foe.name} is finished.` : `${s.foe.name} is out of your reach.`;
    controls = `<p>${esc(why)}</p><div class="row">
      ${s.next ? `<button class="primary" data-action="clash-open" data-id="${esc(s.next.id)}">Face ${esc(s.next.name)}</button>` : ''}
      <button class="${s.next ? 'small' : 'primary'}" data-action="clash-leave">Back to the field</button></div>`;
  } else {
    controls = `${s.stunned ? '<p class="warn">You are stunned. You can only stand your ground this turn.</p>' : ''}
      ${s.tauntedBy ? `<p class="warn">${esc(s.tauntedBy)} taunts you. A strike that can reach ${esc(s.tauntedBy)} will go there instead.${s.next ? ` <button class="small" data-action="clash-open" data-id="${esc(s.next.id)}">Face ${esc(s.next.name)}</button>` : ''}</p>` : ''}
      <div class="clash-choices">${s.choices.map(choice).join('')}
        <button class="clash-choice hold" data-action="clash-pick" data-id=""><strong>Hold your ground</strong><span class="note">no action</span><span class="desc">Brace and let the turn pass.</span></button>
      </div>
      <p class="muted">Each choice is one turn. Take as long as you like. Your companions keep the orders you gave them, and their captains order the rest.</p>
      <button class="small" data-action="clash-leave">Back to the field</button>`;
  }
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
        <dl class="clash-stats">
          <div><dt>${esc(s.hero.name)}</dt><dd>${s.hero.down ? 'down' : `${s.hero.hp} of ${s.hero.maxHp} HP`}${heroState ? `, ${esc(heroState)}` : ''}</dd></div>
          <div><dt>${esc(s.foe.name)}, ${esc(s.foe.title)}</dt><dd>${s.foe.down ? 'down' : `${s.foe.hp} of ${s.foe.maxHp} HP`}${foeState ? `, ${esc(foeState)}` : ''}</dd></div>
        </dl>
        ${last ? `<div class="panel"><h3>The last exchange</h3>${last}${report}</div>` : ''}
        <div class="panel"><h3>${s.over ? 'The battle is decided' : s.facing ? 'Your move' : 'The clash is over'}</h3>${controls}</div>
      </div>
    </div>
  </section>`;
}
