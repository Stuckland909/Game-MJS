import type { ClashChoice, Exchange } from '../core/clash';
import type { Role, Shape, StatusKind, Terrain } from '../core/types';
import { esc } from './text';

/**
 * The first-person clash: the field through the commander's eyes. The scene is a drawing of
 * what the rules already know. It decides nothing and holds no timing: every exchange waits
 * for a choice.
 */
export interface ClashFigure {
  name: string;
  title: string;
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
  hero: { name: string; hp: number; maxHp: number; down: boolean; statuses: StatusKind[]; caster: boolean };
  foe: ClashFigure;
  banner: string;
  /** The ground under the foe. */
  terrain: Terrain | undefined;
  /** Other enemies in sight, drawn far off. */
  others: number;
  choices: (ClashChoice & { damage?: number })[];
  last?: Exchange;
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
  /** Another enemy's taunt holds the commander: strikes within its reach go to it, not to the foe in front. */
  tauntedBy?: string;
}

const GROUND: Record<string, [string, string]> = {
  plain: ['#4f7a4a', '#2f4f33'],
  forest: ['#2f5d3f', '#1c3a2a'],
  brush: ['#5c7d45', '#37502d'],
  hill: ['#8a7a4d', '#5a4f33'],
  water: ['#3f6f95', '#27455f'],
  rock: ['#6b6f76', '#3f4248'],
};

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

const words = (kinds: readonly StatusKind[]): string =>
  [...new Set(kinds.map((k) => STATUS_WORD[k]).filter((w): w is string => !!w))].join(', ');

/** The perspective floor: lines that meet at the horizon and bands that close up as they near it. */
function floor(terrain: Terrain | undefined): string {
  const [near, far] = GROUND[terrain ?? 'plain'] ?? GROUND.plain!;
  const rays = [-420, -260, -140, -50, 50, 140, 260, 420].map((dx) => `<line x1="180" y1="150" x2="${180 + dx}" y2="300"/>`).join('');
  const bands = [1, 1.6, 2.6, 4.4, 8].map((d) => `<line x1="0" y1="${(150 + 150 / d).toFixed(1)}" x2="360" y2="${(150 + 150 / d).toFixed(1)}"/>`).join('');
  return `<defs>
      <linearGradient id="clash-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16263d"/><stop offset="0.7" stop-color="#5b5470"/><stop offset="1" stop-color="#d9965a"/></linearGradient>
      <linearGradient id="clash-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${far}"/><stop offset="1" stop-color="${near}"/></linearGradient>
    </defs>
    <rect x="0" y="0" width="360" height="150" fill="url(#clash-sky)"/>
    <path d="M0,150 L0,128 Q40,104 84,124 Q120,96 170,120 Q214,100 250,122 Q300,98 360,126 L360,150 Z" fill="#1d2b3a"/>
    <rect x="0" y="150" width="360" height="150" fill="url(#clash-ground)"/>
    <g stroke="#0d1b2a" stroke-opacity="0.35" stroke-width="1">${rays}${bands}</g>`;
}

/** Trees, reeds or stones beside the path, by the ground the foe stands on. */
function scenery(terrain: Terrain | undefined): string {
  const tree = (x: number, y: number, s: number): string =>
    `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-6" width="6" height="16" fill="#3b2a1c"/><polygon points="-18,-4 0,-52 18,-4" fill="#1f4a33"/><polygon points="-14,-26 0,-66 14,-26" fill="#27573d"/></g>`;
  const rock = (x: number, y: number, s: number): string => `<polygon transform="translate(${x} ${y}) scale(${s})" points="-20,8 -10,-14 6,-18 20,8" fill="#585c63"/>`;
  const reed = (x: number, y: number): string => `<g stroke="#8fae6a" stroke-width="2" stroke-linecap="round"><line x1="${x}" y1="${y}" x2="${x - 4}" y2="${y - 26}"/><line x1="${x + 6}" y1="${y}" x2="${x + 8}" y2="${y - 32}"/><line x1="${x + 12}" y1="${y}" x2="${x + 17}" y2="${y - 24}"/></g>`;
  switch (terrain) {
    case 'forest':
      return tree(40, 186, 1.5) + tree(318, 190, 1.6) + tree(92, 164, 0.8) + tree(276, 166, 0.85);
    case 'brush':
    case 'water':
      return reed(30, 214) + reed(300, 220) + reed(86, 178) + reed(262, 180);
    case 'hill':
    case 'rock':
      return rock(44, 200, 1.5) + rock(322, 206, 1.7) + rock(100, 168, 0.7);
    default:
      return tree(26, 160, 0.5) + tree(336, 162, 0.55);
  }
}

function badge(shape: Shape, r: number): string {
  switch (shape) {
    case 'square':
      return `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="2"/>`;
    case 'triangle':
      return `<polygon points="0,${-r} ${r},${r * 0.8} ${-r},${r * 0.8}"/>`;
    case 'diamond':
      return `<polygon points="0,${-r * 1.1} ${r},0 0,${r * 1.1} ${-r},0"/>`;
    case 'hexagon':
      return `<polygon points="${r},0 ${r / 2},${r * 0.87} ${-r / 2},${r * 0.87} ${-r},0 ${-r / 2},${-r * 0.87} ${r / 2},${-r * 0.87}"/>`;
    case 'star':
      return `<polygon points="0,${-r * 1.2} ${r * 0.35},${-r * 0.35} ${r * 1.15},${-r * 0.35} ${r * 0.5},${r * 0.2} ${r * 0.75},${r} 0,${r * 0.5} ${-r * 0.75},${r} ${-r * 0.5},${r * 0.2} ${-r * 1.15},${-r * 0.35} ${-r * 0.35},${-r * 0.35}"/>`;
    default:
      return `<circle r="${r}"/>`;
  }
}

/**
 * The enemy in front: a plain figure in the enemy's red, with what it carries shown by its role.
 * The badge on its chest is the same shape and letter as its piece on the board.
 */
function figure(f: ClashFigure): string {
  const scale = (f.distance <= 1 ? 1 : f.distance === 2 ? 0.72 : f.distance === 3 ? 0.56 : 0.44) * (f.boss ? 1.18 : 1);
  const feet = f.distance <= 1 ? 262 : f.distance === 2 ? 232 : f.distance === 3 ? 212 : 198;
  const body = '#8f2f27';
  const dark = '#5e1d18';
  const trim = '#ffd2cc';
  const kit =
    f.role === 'tank'
      ? `<path d="M-46,-86 L-16,-92 L-16,-40 Q-31,-22 -46,-40 Z" fill="#7a7f88" stroke="${trim}" stroke-width="2"/><line x1="30" y1="-70" x2="44" y2="-128" stroke="#c9ccd2" stroke-width="5" stroke-linecap="round"/>`
      : f.role === 'healer'
        ? `<line x1="34" y1="-10" x2="34" y2="-150" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/><circle cx="34" cy="-154" r="8" fill="#5fd4c4" stroke="${trim}" stroke-width="2"/>`
        : `<line x1="30" y1="-64" x2="58" y2="-134" stroke="#c9ccd2" stroke-width="5" stroke-linecap="round"/><line x1="24" y1="-74" x2="40" y2="-66" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/>`;
  const crown = f.boss ? `<polygon points="-15,-150 -15,-166 -7,-158 0,-170 7,-158 15,-166 15,-150" fill="#d4a84b" stroke="#3b2a1c" stroke-width="1.5"/>` : '';
  const pose = f.down ? ' rotate(82) translate(-30 40)' : '';
  return `<g class="clash-foe${f.down ? ' down' : ''}" transform="translate(180 ${feet}) scale(${scale.toFixed(2)})${pose}">
      <ellipse cx="0" cy="2" rx="46" ry="9" fill="#0d1b2a" opacity="0.4"/>
      <path d="M-18,0 L-14,-52 L14,-52 L18,0 L6,0 L0,-34 L-6,0 Z" fill="${dark}"/>
      <path d="M-26,-50 Q-30,-104 -18,-112 L18,-112 Q30,-104 26,-50 Z" fill="${body}" stroke="${trim}" stroke-width="2" stroke-dasharray="6 3"/>
      <path d="M-24,-106 L-40,-62 L-30,-58 L-18,-92 Z M24,-106 L40,-62 L30,-58 L18,-92 Z" fill="${dark}"/>
      <circle cx="0" cy="-130" r="19" fill="${body}" stroke="${trim}" stroke-width="2"/>
      <path d="M-11,-133 L-3,-130 M11,-133 L3,-130" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
      ${crown}${kit}
      <g transform="translate(0 -82)" fill="#b23a30" stroke="${trim}" stroke-width="2">${badge(f.shape, 13)}</g>
      <text x="0" y="-77" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="system-ui">${esc(f.name.charAt(0))}</text>
    </g>`;
}

/** The commander's own hands at the bottom of the view: a shield arm and a blade, or a staff for a caster. */
function hands(banner: string, caster: boolean): string {
  const left = `<path d="M-10,300 L26,236 Q62,214 96,236 L92,300 Z" fill="${esc(banner)}" stroke="#f4ead5" stroke-width="3"/><circle cx="58" cy="262" r="9" fill="#f4ead5" opacity="0.8"/>`;
  const right = caster
    ? `<line x1="322" y1="306" x2="286" y2="176" stroke="#6b4a2a" stroke-width="9" stroke-linecap="round"/><circle cx="284" cy="170" r="12" fill="#5fd4c4" stroke="#f4ead5" stroke-width="3"/>`
    : `<polygon points="318,306 300,300 262,186 270,178 280,186 334,292" fill="#c9ccd2" stroke="#f4ead5" stroke-width="2"/><rect x="292" y="282" width="46" height="9" rx="3" transform="rotate(-18 315 286)" fill="#6b4a2a"/>`;
  return `<g class="clash-hands">${left}${right}</g>`;
}

function bar(x: number, y: number, w: number, share: number, colour: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="8" rx="2" fill="#1a1a1a" stroke="#f4ead5" stroke-width="1"/><rect x="${x + 1}" y="${y + 1}" width="${(Math.max(0, Math.min(1, share)) * (w - 2)).toFixed(1)}" height="6" rx="1.5" fill="${colour}"/>`;
}

function sceneSvg(s: ClashScene): string {
  const far = Array.from({ length: Math.min(4, s.others) }, (_, i) => {
    const x = [70, 292, 118, 246][i]!;
    return `<g transform="translate(${x} 166) scale(0.2)" fill="#5e1d18"><path d="M-26,-50 Q-30,-104 -18,-112 L18,-112 Q30,-104 26,-50 L18,0 L-18,0 Z"/><circle cx="0" cy="-130" r="19"/></g>`;
  }).join('');
  const x = s.last;
  const hit = x && x.dealt > 0 ? `<text class="clash-num" x="218" y="96" font-size="26" font-weight="700" fill="#ffd27a" stroke="#0d1b2a" stroke-width="0.8" font-family="system-ui">-${x.dealt}</text>` : '';
  const hurt = x && x.taken + x.takenElsewhere > 0 ? `<text class="clash-num" x="150" y="284" font-size="26" font-weight="700" fill="#ff7a6b" stroke="#0d1b2a" stroke-width="0.8" font-family="system-ui">-${x.taken + x.takenElsewhere}</text>` : '';
  const label = `The view from ${s.hero.name}'s eyes. ${s.foe.down ? `${s.foe.name} is down.` : `Enemy ${s.foe.name} stands ${s.foe.distance <= 1 ? 'toe to toe' : `${s.foe.distance} hexes off`} with ${s.foe.hp} of ${s.foe.maxHp} HP.`}`;
  return `<svg class="clash-scene${x && x.taken > 0 ? ' struck' : ''}" viewBox="0 0 360 300" role="img" aria-label="${esc(label)}">
    ${floor(s.terrain)}
    ${scenery(s.terrain)}
    ${far}
    ${figure(s.foe)}
    ${s.foe.down ? '' : bar(120, 24, 120, s.foe.hp / s.foe.maxHp, '#ff7a6b')}
    <text x="180" y="18" text-anchor="middle" font-size="15" font-weight="700" fill="#f4ead5" font-family="system-ui">${esc(s.foe.name)}</text>
    ${hit}
    ${hands(s.banner, s.hero.caster)}
    ${hurt}
  </svg>`;
}

/** What the last exchange did, in plain sentences. */
export function exchangeLines(x: Exchange, foe: string): string[] {
  const out: string[] = [];
  if (x.dealt > 0) out.push(`You struck ${foe} for ${x.dealt}.`);
  else if (x.pulled !== undefined) out.push(`A taunt pulled your blow onto another enemy${x.pulled ? ` for ${x.pulled}` : ''}.`);
  else if (x.missed) out.push(`Your blow did not land. ${foe} was out of reach.`);
  if (x.onFoe.length && words(x.onFoe)) out.push(`${foe} is now ${words(x.onFoe)}.`);
  if (x.taken > 0) out.push(`${foe} struck you for ${x.taken}.`);
  if (x.takenElsewhere > 0) out.push(`Others on the field hurt you for ${x.takenElsewhere}.`);
  if (x.healed > 0) out.push(`You got back ${x.healed} HP.`);
  if (x.onHero.length && words(x.onHero)) out.push(`You are now ${words(x.onHero)}.`);
  if (x.foeFell) out.push(`${foe} is down.`);
  else if (x.foeYielded) out.push(`${foe} throws down its arms.`);
  if (x.heroFell) out.push('You are down.');
  if (!out.length) out.push('Neither of you landed a blow.');
  return out;
}

const CLOSED: Record<NonNullable<ClashChoice['closed']>, string> = { stunned: 'stunned', cooldown: 'not ready', spent: 'none left', silenced: 'silenced', range: 'out of reach' };

export function viewClash(s: ClashScene): string {
  const last = s.last ? `<ul class="clash-log" role="status">${exchangeLines(s.last, s.foe.name).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
  const report = s.reportLines?.length ? `<details class="clash-report"><summary>Read the rest of the field, turn ${s.turn - (s.over ? 0 : 1)}</summary><ol>${s.reportLines.map((l) => `<li>${l}</li>`).join('')}</ol></details>` : '';
  const choice = (c: ClashScene['choices'][number]): string => {
    const note = !c.open && c.closed ? (c.closed === 'cooldown' ? `ready in ${c.wait}` : CLOSED[c.closed]) : c.damage ? `about ${c.damage} damage` : c.aim === 'guard' ? 'on yourself' : '';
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
      <div class="clash-view">${sceneSvg(s)}
        <dl class="clash-stats">
          <div><dt>${esc(s.hero.name)}</dt><dd>${s.hero.down ? 'down' : `${s.hero.hp} of ${s.hero.maxHp} HP`}${heroState ? `, ${esc(heroState)}` : ''}</dd></div>
          <div><dt>${esc(s.foe.name)}, ${esc(s.foe.title)}</dt><dd>${s.foe.down ? 'down' : `${s.foe.hp} of ${s.foe.maxHp} HP`}${foeState ? `, ${esc(foeState)}` : ''}</dd></div>
        </dl>
      </div>
      <div class="stack">
        ${last ? `<div class="panel"><h3>The last exchange</h3>${last}${report}</div>` : ''}
        <div class="panel"><h3>${s.over ? 'The battle is decided' : s.facing ? 'Your move' : 'The clash is over'}</h3>${controls}</div>
      </div>
    </div>
  </section>`;
}
