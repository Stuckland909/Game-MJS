import { gameData } from '../config';
import { inHand } from './hand';
import { classTile, heroPicture, pictureCard, raceTile } from './portrait';
import { TIER_IDS } from '../core/portraits';
import {
  allowedGear,
  classOf, specOf,
  derive,
  fitGear as fit,
  levelOf,
  pointsSpent,
  quickStartSheet,
  STAT_HELP,
  STAT_KEYS,
  STAT_MAX,
  STAT_MIN,
  STAT_NAMES,
  STAT_POINTS,
  suggestedStats,
  validateSheet,
  type Mods,
  type Sheet,
  type StatKey,
  declaredSpec,
} from '../core/character';
import type { AbilityDef } from '../core/types';
import { badge, crestGlyph } from './crest';
import { specChips } from './muster';
import { DAMAGE_LABEL, esc } from './text';

export const STEP_NAMES = ['Name', 'People', 'Class', 'Stats', 'Traits', 'Background', 'Gear', 'Banner'] as const;

export interface Draft {
  /** Save slot the finished character goes to. */
  slot: number;
  /** Steps on offer, as indexes into STEP_NAMES. Refitting an existing commander offers gear and banner only. */
  steps: number[];
  index: number;
  sheet: Sheet;
  refit: boolean;
  /** True once the player has moved a stat point. Until then the spread follows the class chosen. */
  statsTouched?: boolean;
}

export function newDraft(slot: number, name: string): Draft {
  return { slot, steps: STEP_NAMES.map((_, i) => i), index: 0, sheet: quickStartSheet(name), refit: false };
}

/** Change gear and banner on a commander who already exists. */
export function refitDraft(slot: number, sheet: Sheet): Draft {
  return { slot, steps: [6, 7], index: 0, sheet: structuredClone(sheet), refit: true };
}

/** Strip anything that is not a plain letter, digit, space, hyphen or apostrophe. Names are shown in many places. */
export function cleanName(raw: string): string {
  return raw
    .replace(/[^\p{L}\p{N} '\-]/gu, '')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, 20);
}

const colourHex = (id: string): string => gameData.gear.banner.colours.find((c) => c.id === id)?.hex ?? '#d4a84b';

export function bannerOf(sheet: Sheet): { colour: string; crest: string } {
  return { colour: colourHex(sheet.banner.colour), crest: sheet.banner.crest };
}

const signed = (n: number, unit = ''): string => `${n > 0 ? '+' : ''}${n}${unit}`;

export function modsText(m: Mods | undefined): string {
  if (!m) return '';
  const parts: string[] = [];
  if (m.hpPct) parts.push(`HP ${signed(m.hpPct, '%')}`);
  if (m.damagePct) parts.push(`damage ${signed(m.damagePct, '%')}`);
  if (m.physPct) parts.push(`physical damage ${signed(m.physPct, '%')}`);
  if (m.spellPct) parts.push(`spell damage ${signed(m.spellPct, '%')}`);
  if (m.healPct) parts.push(`healing and shields ${signed(m.healPct, '%')}`);
  if (m.defence) parts.push(`armour ${signed(Math.round(m.defence * 100), '%')}`);
  if (m.initiative) parts.push(`initiative ${signed(m.initiative)}`);
  if (m.move) parts.push(`move ${signed(m.move)}`);
  if (m.vision) parts.push(`sight ${signed(m.vision)}`);
  if (m.companionHpPct) parts.push(`companion HP ${signed(m.companionHpPct, '%')}`);
  if (m.enemyMorale) parts.push(`enemy morale ${signed(m.enemyMorale)}`);
  if (m.startItem) parts.push(`starts with a ${m.startItem}`);
  if (m.formTurns) parts.push(`forms last ${signed(m.formTurns)} turns`);
  if (m.formCooldown) parts.push(`form cooldown ${signed(m.formCooldown)}`);
  if (m.formHpPct) parts.push(`form HP ${signed(m.formHpPct, '%')}`);
  if (m.formDamagePct) parts.push(`form damage ${signed(m.formDamagePct, '%')}`);
  return parts.join(', ');
}

export function abilityLine(a: AbilityDef): string {
  const turns = (n: number): string => `${n} turn${n === 1 ? '' : 's'}`;
  const bits = a.effects.flatMap((e): string[] => {
    switch (e.kind) {
      case 'damage':
        return [`${e.amount} ${DAMAGE_LABEL[e.dtype]} damage`];
      case 'dot':
        return [`${e.amount} ${DAMAGE_LABEL[e.dtype]} a turn for ${turns(e.turns)}`];
      case 'heal':
        return [`heals ${e.amount}`];
      case 'shield':
        return [`shield of ${e.amount} for ${turns(e.turns)}`];
      case 'ward':
        return [`${e.substance} ward of ${e.amount} for ${turns(e.turns)}`];
      case 'dr':
        return [`${e.percent}% less damage for ${turns(e.turns)}`];
      case 'root':
      case 'stun':
      case 'slow':
      case 'silence':
      case 'haste':
      case 'stealth':
      case 'taunt':
        return [`${e.kind} for ${turns(e.turns)}`];
      case 'knockback':
        return [`knocks back ${e.hexes}`];
      case 'morale':
        return [`morale -${e.amount}`];
      case 'calm':
        return ['wipes all threat'];
      case 'tame':
        return ['tames a wild beast'];
      case 'recoil':
        return [`costs you ${Math.round(e.fraction * 100)}% of the damage`];
      case 'drain':
        return [`heals you for ${Math.round(e.fraction * 100)}% of the damage`];
      case 'rest':
        return [`then rest ${turns(e.turns)}`];
      case 'terrain':
        return [`${e.terrain} for ${turns(e.turns)}`];
      case 'portal':
        return [`portal for ${turns(e.turns)}`];
      case 'transform':
        return e.templateId ? [`lasts ${turns(e.turns)}`] : [];
      case 'movement':
        return e.mode === 'glide' ? [`glide for ${turns(e.turns)}`] : [e.mode];
      case 'conjure':
        return [`${e.count} ${e.itemId}`];
      default:
        return [e.kind];
    }
  });
  // Two identical effects read as one line with a count.
  const merged: { text: string; count: number }[] = [];
  for (const b of bits) {
    const hit = merged.find((m) => m.text === b);
    if (hit) hit.count++;
    else merged.push({ text: b, count: 1 });
  }
  const lines = merged.map((m) => (m.count === 1 ? m.text : `${m.text} ${m.count === 2 ? 'twice' : `${m.count} times`}`));
  const range = a.target === 'self' ? (a.area ? `Around you, ${a.area} hex${a.area === 1 ? '' : 'es'}` : 'On self') : `Range ${a.range}${a.area ? `, area ${a.area}` : ''}`;
  return `${lines.length ? `${cap(lines.join(', '))}. ` : ''}${range}${a.cooldown ? `, cooldown ${a.cooldown}` : ''}.`;
}

/** Why the current step cannot be left yet, if anything. */
export function stepProblem(d: Draft): string | undefined {
  const s = d.sheet;
  const race = gameData.races.find((r) => r.id === s.raceId);
  switch (STEP_NAMES[d.steps[d.index] ?? 0]) {
    case 'Name':
      return s.name.trim() ? undefined : 'Enter a name.';
    case 'People':
      return race && s.freeLean.length < race.freeLean ? `Place ${race.freeLean - s.freeLean.length} more free point${race.freeLean - s.freeLean.length === 1 ? '' : 's'}.` : undefined;
    case 'Class':
      if (!classOf(gameData, s).available) return 'Pick a class that is ready.';
      // The specialisation is declared at the start. A commander who already holds one has nothing to declare.
      return s.specId || declaredSpec(gameData, s) || !(classOf(gameData, s).specs ?? []).some((x) => x.available) ? undefined : 'Pick a specialisation.';
    case 'Stats':
      return pointsSpent(s.stats) > STAT_POINTS ? 'Too many points spent.' : undefined;
    case 'Traits':
      return new Set(s.traits).size === 2 ? undefined : 'Pick two traits.';
    default:
      return undefined;
  }
}

const fitGear = (s: Sheet): void => fit(gameData, s);

/** Apply one creator tap to the draft. Returns true when the draft is finished and legal. */
export function creatorAction(d: Draft, action: string, data: DOMStringMap): boolean {
  const s = d.sheet;
  const id = data.id ?? '';
  switch (action) {
    case 'cr-next':
      if (stepProblem(d)) return false;
      if (d.index < d.steps.length - 1) d.index++;
      else {
        s.name = s.name.trim();
        return validateSheet(gameData, s).length === 0;
      }
      return false;
    case 'cr-back':
      if (d.index > 0) d.index--;
      return false;
    case 'cr-goto': {
      const n = Number(data.step);
      // Jump back freely. Jump forward only past steps that are complete.
      if (Number.isInteger(n) && n >= 0 && n < d.steps.length) {
        while (d.index > n) d.index--;
        while (d.index < n && !stepProblem(d)) d.index++;
      }
      return false;
    }
    case 'cr-race': {
      const race = gameData.races.find((r) => r.id === id);
      if (race) {
        s.raceId = race.id;
        s.freeLean = s.freeLean.slice(0, race.freeLean);
      }
      return false;
    }
    case 'cr-lean': {
      const race = gameData.races.find((r) => r.id === s.raceId);
      const k = STAT_KEYS.find((x) => x === id);
      if (!race || !k) return false;
      if (s.freeLean.includes(k)) s.freeLean = s.freeLean.filter((x) => x !== k);
      else s.freeLean = [...s.freeLean, k].slice(-race.freeLean);
      return false;
    }
    case 'cr-class': {
      const cls = gameData.classes.find((c) => c.id === id);
      if (cls?.available && cls.id !== s.classId) {
        s.classId = cls.id;
        delete s.specId;
        delete s.path;
        s.talents = {};
        if (!d.statsTouched) s.stats = suggestedStats(cls.id);
        // Gear starts as the class would carry it: its heaviest armour and its first weapon.
        const allowed = allowedGear(gameData, s);
        s.armour = allowed.armour[allowed.armour.length - 1] ?? 'none';
        s.weapon = allowed.weapons[0] ?? s.weapon;
        s.offhand = allowed.offhands[0] ?? 'none';
        fitGear(s);
      }
      return false;
    }
    case 'cr-path':
      if (!s.specId && (classOf(gameData, s).specs ?? []).some((x) => x.id === id && x.available)) s.path = id;
      return false;
    case 'cr-stat': {
      const k = STAT_KEYS.find((x) => x === id);
      if (!k) return false;
      const next = s.stats[k] + (data.dir === 'up' ? 1 : -1);
      if (next < STAT_MIN || next > STAT_MAX) return false;
      if (data.dir === 'up' && pointsSpent(s.stats) >= STAT_POINTS) return false;
      s.stats = { ...s.stats, [k]: next };
      d.statsTouched = true;
      return false;
    }
    case 'cr-trait':
      if (!gameData.traits.some((t) => t.id === id)) return false;
      if (s.traits.includes(id)) s.traits = s.traits.filter((t) => t !== id);
      else s.traits = [...s.traits, id].slice(-2);
      return false;
    case 'cr-background':
      if (gameData.backgrounds.some((b) => b.id === id)) s.backgroundId = id;
      return false;
    case 'cr-armour':
      if (allowedGear(gameData, s).armour.includes(id)) s.armour = id;
      return false;
    case 'cr-weapon':
      if (allowedGear(gameData, s).weapons.includes(id)) {
        s.weapon = id;
        fitGear(s);
      }
      return false;
    case 'cr-offhand': {
      const weapon = gameData.gear.weapons.find((w) => w.id === s.weapon);
      const allowed = allowedGear(gameData, s);
      const second = gameData.gear.weapons.find((w) => w.id === id);
      const ok = second ? allowed.dualWield && second.hands === 1 && allowed.weapons.includes(id) : allowed.offhands.includes(id);
      if (ok && (weapon?.hands !== 2 || id === 'none')) s.offhand = id;
      return false;
    }
    case 'cr-colour':
      if (gameData.gear.banner.colours.some((c) => c.id === id)) s.banner = { ...s.banner, colour: id };
      return false;
    case 'cr-crest':
      if (gameData.gear.banner.crests.includes(id)) s.banner = { ...s.banner, crest: id };
      return false;
    default:
      return false;
  }
}

/* ---------- views ---------- */

function card(action: string, id: string, pressed: boolean, title: string, body: string, opts: { disabled?: boolean; tag?: string; art?: string; below?: string } = {}): string {
  const words = `<span class="card-title">${esc(title)}${opts.tag ? ` <span class="pill">${esc(opts.tag)}</span>` : ''}</span>
    <span class="card-body">${body}</span>`;
  return `<button class="card ${opts.art ? 'with-art' : ''}" data-action="${action}" data-id="${esc(id)}" aria-pressed="${pressed}" ${opts.disabled ? 'disabled' : ''}>
    ${opts.art ? `${opts.art}<span class="card-text">${words}</span>${opts.below ?? ''}` : words}
  </button>`;
}

function leanText(lean: Partial<Record<StatKey, number>>, free: number): string {
  const parts = STAT_KEYS.filter((k) => lean[k]).map((k) => `${signed(lean[k] ?? 0)} ${STAT_NAMES[k]}`);
  if (free) parts.push(`${signed(free)} to any stats you choose`);
  return parts.join(', ');
}

function stepName(d: Draft): string {
  const s = d.sheet;
  return `<h2>Who commands?</h2>
    <p>The Chronicler needs a name for the dispatches. First names only.</p>
    <label for="cr-name" class="field-label">Commander's name</label>
    <input id="cr-name" class="text-input" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(s.name)}">`;
}

function stepRace(d: Draft): string {
  const s = d.sheet;
  const race = gameData.races.find((r) => r.id === s.raceId);
  const cards = gameData.races
    .map((r) =>
      card(
        'cr-race',
        r.id,
        r.id === s.raceId,
        r.name,
        `${esc(r.blurb)}<br><strong>${esc(leanText(r.lean, r.freeLean))}.</strong><br><strong>${esc(r.trait.name)}:</strong> ${esc(r.trait.desc)}<br>${r.kin ? `<strong>${esc(r.kin.name)}:</strong> ${esc(r.kin.classes.length >= gameData.classes.length ? `at home in every calling. ${r.kin.desc}` : `${r.kin.desc.replace(/\.$/, '')} as a ${r.kin.classes.map((id) => gameData.classes.find((c) => c.id === id)?.name ?? '').join(', ')}.`)}<br>` : ''}<span class="muted">Starting beast: ${esc(r.beast)}. Forms: ${esc(r.forms.join(', '))}.</span>`,
        { art: pictureCard(raceTile(r.id), { name: r.name, cls: 'sm', caption: '', inline: true }) },
      ),
    )
    .join('');
  const free =
    race && race.freeLean > 0
      ? `<div class="panel"><h3>${esc(race.name)} free points: choose ${race.freeLean}</h3><div class="row">${STAT_KEYS.map(
          (k) => `<button class="small" data-action="cr-lean" data-id="${k}" aria-pressed="${s.freeLean.includes(k)}">+1 ${esc(STAT_NAMES[k])}</button>`,
        ).join('')}</div></div>`
      : '';
  return `<h2>Choose a people</h2><div class="cards">${cards}</div>${free}`;
}

function stepClass(d: Draft): string {
  const race = gameData.races.find((r) => r.id === d.sheet.raceId);
  const cards = gameData.classes
    .map((c) => {
      const on = c.id === d.sheet.classId;
      // Each class shows as it was painted. The chosen class also shows what this hero becomes, tier by tier.
      const art = pictureCard(classTile(c.id), { name: c.name, classId: c.id, cls: 'sm', caption: '', inline: true });
      let below = '';
      if (on && art) {
        // The path declared is taken up at level 10, so the looks at 10 and 20 are that path's where it has a painting of its own.
        const looks = TIER_IDS.map((t) => heroPicture({ ...d.sheet, specId: d.sheet.specId ?? d.sheet.path, name: d.sheet.name || 'Your commander' }, t));
        const sketch = looks.some((p) => p.kind === 'art' && p.sketch);
        // The names go under the strip as words: a caption wider than its picture would push the strip out of a narrow card.
        const names = looks.map((p, i) => (p.kind === 'art' && p.label ? `${p.label} at level ${[1, 10, 20][i]}` : '')).filter(Boolean);
        below = `<span class="tier-strip">${looks.map((p) => pictureCard(p, { name: c.name, classId: c.id, inline: true, note: false, caption: '' })).join('')}</span>
          <span class="tier-note">${esc(names.join(', '))}.${sketch ? ` Ledger sketches: no ${esc(race?.name ?? '')} ${esc(c.name)} is painted yet.` : ''}</span>`;
      }
      return card('cr-class', c.id, on, c.name, esc(c.blurb), { ...(c.available ? {} : { disabled: true, tag: 'Coming in the next expansion' }), art, below });
    })
    .join('');
  const path = d.sheet.specId ? '' : specChips('cr-path', d.sheet.classId, d.sheet.path);
  return `<h2>Choose a class</h2><div class="cards">${cards}</div>${path ? `<div class="panel" id="cr-path"><h3>Choose a specialisation</h3><p>You declare it now and take it up at level 10.</p>${path}</div>` : ''}`;
}

function stepStats(d: Draft): string {
  const s = d.sheet;
  const race = gameData.races.find((r) => r.id === s.raceId);
  const left = STAT_POINTS - pointsSpent(s.stats);
  const rows = STAT_KEYS.map((k) => {
    const lean = (race?.lean[k] ?? 0) + (s.freeLean.includes(k) ? 1 : 0);
    const total = s.stats[k] + lean;
    return `<div class="stat-row">
      <div><strong>${esc(STAT_NAMES[k])}</strong><br><span class="muted">${esc(STAT_HELP[k])}</span></div>
      <div class="stepper">
        <button data-action="cr-stat" data-id="${k}" data-dir="down" aria-label="Lower ${esc(STAT_NAMES[k])}" ${s.stats[k] <= STAT_MIN ? 'disabled' : ''}>−</button>
        <span class="stat-value" aria-label="${esc(STAT_NAMES[k])} ${total}">${total}${lean ? `<small>${s.stats[k]} ${signed(lean)}</small>` : ''}</span>
        <button data-action="cr-stat" data-id="${k}" data-dir="up" aria-label="Raise ${esc(STAT_NAMES[k])}" ${s.stats[k] >= STAT_MAX || left <= 0 ? 'disabled' : ''}>+</button>
      </div>
    </div>`;
  }).join('');
  return `<h2>Set your stats</h2>
    <p>Each step costs one point. Lower one stat to raise another. <strong class="points" role="status">Points left: ${left}</strong></p>
    <div class="panel">${rows}</div>`;
}

function stepTraits(d: Draft): string {
  const s = d.sheet;
  const cards = gameData.traits
    .map((t) =>
      card(
        'cr-trait',
        t.id,
        s.traits.includes(t.id),
        t.name,
        `<span class="plus">For: ${esc(t.benefit.text)}</span><br><span class="minus">Against: ${esc(t.cost.text)}</span>`,
        t.personal ? { tag: `${s.name || 'Mark'}'s own` } : {},
      ),
    )
    .join('');
  return `<h2>Choose two traits</h2><p>Each trait gives one thing and costs another. <strong role="status">Chosen: ${s.traits.length} of 2</strong></p><div class="cards">${cards}</div>`;
}

function stepBackground(d: Draft): string {
  const cards = gameData.backgrounds.map((b) => card('cr-background', b.id, b.id === d.sheet.backgroundId, b.name, esc(b.perk))).join('');
  return `<h2>Choose a background</h2><p>What the commander did before the war. One small perk.</p><div class="cards">${cards}</div>`;
}

function stepGear(d: Draft): string {
  const s = d.sheet;
  const cls = classOf(gameData, s);
  const allowed = allowedGear(gameData, s);
  const weapon = gameData.gear.weapons.find((w) => w.id === s.weapon);
  const barred = (names: string[]): string => (names.length ? `<p class="muted">Not for a ${esc(cls.name)}: ${esc(names.join(', '))}.</p>` : '');
  const armour = gameData.gear.armour
    .filter((a) => allowed.armour.includes(a.id))
    .map((a) => card('cr-armour', a.id, a.id === s.armour, a.name, `Armour ${Math.round(a.defence * 100)}%, initiative ${signed(a.initiative)}`))
    .join('');
  const weapons = gameData.gear.weapons
    .filter((w) => allowed.weapons.includes(w.id))
    .map((w) => card('cr-weapon', w.id, w.id === s.weapon, w.name, `${w.hands === 2 ? 'Two hands' : 'One hand'}. ${esc(cap(modsText(w.mods)))}`))
    .join('');
  const offhands = gameData.gear.offhands
    .filter((o) => allowed.offhands.includes(o.id))
    .map((o) => card('cr-offhand', o.id, o.id === s.offhand, o.name, esc(cap(modsText(o.mods)) || 'Nothing carried'), { disabled: weapon?.hands === 2 && o.id !== 'none' }))
    .join('');
  const seconds = allowed.dualWield
    ? gameData.gear.weapons
        .filter((w) => w.hands === 1 && allowed.weapons.includes(w.id))
        .map((w) => card('cr-offhand', w.id, w.id === s.offhand, `Second weapon: ${w.name.toLowerCase()}`, esc(cap(modsText(w.mods))), { disabled: weapon?.hands === 2 }))
        .join('')
    : '';
  const face = pictureCard(heroPicture({ ...s, name: s.name || 'Your commander' }), { name: s.name || 'Your commander', classId: s.classId, cls: 'sm', caption: '' });
  return `<h2>Arm yourself</h2>
    <p>Heavier armour protects more and acts later. Each class has its limits.</p>
    <div class="gear-now">${face}${inHand(s.weapon, s.offhand)}</div>
    <p class="muted">The painting keeps the weapon it was painted with. The drawing beside it follows what you choose here.</p>
    <h3>Armour</h3><div class="cards">${armour}</div>
    ${barred(gameData.gear.armour.filter((a) => !allowed.armour.includes(a.id)).map((a) => a.name.toLowerCase()))}
    <h3>Weapon</h3><div class="cards">${weapons}</div>
    ${barred(gameData.gear.weapons.filter((w) => !allowed.weapons.includes(w.id)).map((w) => w.name.toLowerCase()))}
    <h3>Off hand</h3><div class="cards">${offhands}${seconds}</div>
    ${weapon?.hands === 2 ? `<p class="muted">A ${esc(weapon.name.toLowerCase())} takes both hands.</p>` : ''}
    ${barred(gameData.gear.offhands.filter((o) => !allowed.offhands.includes(o.id)).map((o) => o.name.toLowerCase()))}`;
}

function stepBanner(d: Draft): string {
  const s = d.sheet;
  const b = bannerOf(s);
  const colours = gameData.gear.banner.colours
    .map(
      (c) =>
        `<button class="swatch" data-action="cr-colour" data-id="${esc(c.id)}" aria-pressed="${c.id === s.banner.colour}"><span class="dot" style="background:${c.hex}"></span>${esc(c.name)}</button>`,
    )
    .join('');
  const crests = gameData.gear.banner.crests
    .map(
      (c) =>
        `<button class="swatch" data-action="cr-crest" data-id="${esc(c)}" aria-pressed="${c === s.banner.crest}"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">${crestGlyph(c, 0, 0, 24, b.colour)}</svg>${esc(cap(c))}</button>`,
    )
    .join('');
  return `<h2>Raise your banner</h2>
    <p>Every unit in your party carries this colour and crest.</p>
    <div class="banner-preview">${badge(b.colour, b.crest)}</div>
    <h3>Colour</h3><div class="row">${colours}</div>
    <h3>Crest</h3><div class="row">${crests}</div>`;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The commander at a glance: the numbers this build takes into battle. */
export function sheetSummary(sheet: Sheet): string {
  const race = gameData.races.find((r) => r.id === sheet.raceId);
  const cls = classOf(gameData, sheet);
  const spec = specOf(gameData, sheet);
  let d;
  try {
    d = derive(gameData, sheet);
  } catch {
    return '';
  }
  const pct = (m: number): string => signed(Math.round((m - 1) * 100), '%');
  return `<div class="panel summary">
    <h3>${esc(sheet.name.trim() || 'Commander')}, ${esc(race?.name ?? '')} ${spec ? `${esc(spec.name)} ` : ''}${esc(cls.name)}, level ${levelOf(sheet)}</h3>
    <div class="stat-grid">
      <span>HP <strong>${d.maxHp}</strong></span><span>Move <strong>${d.move}</strong></span><span>Initiative <strong>${d.initiative}</strong></span>
      <span>Sight <strong>${d.vision}</strong></span><span>Armour <strong>${Math.round(d.defence * 100)}%</strong></span><span>Spells <strong>${pct(d.spellMult)}</strong></span>
      <span>Physical <strong>${pct(d.physMult)}</strong></span><span>Healing <strong>${pct(d.healMult)}</strong></span><span>Companion morale <strong>${signed(d.companionMorale)}</strong></span>
    </div>
    <ul class="ability-list">${d.abilities.map((a) => `<li><strong>${esc(a.name)}</strong>: ${esc(abilityLine(a))}</li>`).join('')}</ul>
  </div>`;
}

export function viewCreator(d: Draft): string {
  const stepIdx = d.steps[d.index] ?? 0;
  const name = STEP_NAMES[stepIdx];
  const body =
    name === 'Name'
      ? stepName(d)
      : name === 'People'
        ? stepRace(d)
        : name === 'Class'
          ? stepClass(d)
          : name === 'Stats'
            ? stepStats(d)
            : name === 'Traits'
              ? stepTraits(d)
              : name === 'Background'
                ? stepBackground(d)
                : name === 'Gear'
                  ? stepGear(d)
                  : stepBanner(d);
  const problem = stepProblem(d);
  const last = d.index === d.steps.length - 1;
  const errors = last ? validateSheet(gameData, d.sheet) : [];
  const nav = d.steps
    .map(
      (s, i) =>
        `<li><button class="step-dot" data-action="cr-goto" data-step="${i}" ${i === d.index ? 'aria-current="step"' : ''} aria-label="Step ${i + 1}: ${esc(STEP_NAMES[s] ?? '')}">${i + 1}</button></li>`,
    )
    .join('');
  return `<section class="screen creator">
    <div class="creator-head">
      <p class="muted">${d.refit ? 'Refit' : 'New commander'}. Step ${d.index + 1} of ${d.steps.length}: ${esc(name ?? '')}</p>
      <ol class="steps" aria-label="Creator steps">${nav}</ol>
    </div>
    <div class="creator-body">
      <div>${body}</div>
      <div>${sheetSummary(d.sheet)}</div>
    </div>
    ${problem ? `<p class="warn-line" role="status">${esc(problem)}</p>` : ''}
    ${errors.length ? `<p class="warn-line" role="alert">${esc(errors[0] ?? '')}</p>` : ''}
    <div class="row creator-foot">
      <button data-action="${d.index === 0 ? 'cr-cancel' : 'cr-back'}">${d.index === 0 ? 'Cancel' : 'Back'}</button>
      <button class="primary" data-action="cr-next" ${problem || errors.length ? 'disabled' : ''}>${last ? (d.refit ? 'Save changes' : 'Take the field') : 'Next'}</button>
    </div>
  </section>`;
}
