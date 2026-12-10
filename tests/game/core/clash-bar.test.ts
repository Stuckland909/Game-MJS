import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, suggestedParty } from '../../../src/game/core/character';
import { clashChoices, clashFoes, cycleFoe, firstChoice, heroOf, type ClashChoice } from '../../../src/game/core/clash';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn, template, type Content } from '../../../src/game/core/game';
import { distance } from '../../../src/game/core/hex';
import type { AbilityDef, GameState, Unit } from '../../../src/game/core/types';
import { glyphOf, viewClash, type ClashScene } from '../../../src/game/ui/clash';

const mission = missions[0]!;

/** Let the captains fight until an enemy is within the commander's reach. */
function untilFacing(classId: string, seed: number): { content: Content; state: GameState } {
  const sheet = readyHero(gameData, classId, 4, 'Mark');
  const built = buildBattle(content, gameData, mission, sheet, suggestedParty(content, gameData, mission, sheet));
  let s = createGame(mission, built.content, 'normal', seed, built.opts);
  for (let i = 0; i < 12 && s.outcome === 'ongoing' && clashFoes(built.content, s).length === 0; i++) {
    s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 1), planOrders(built.content, s, 'enemy', 'normal')).state;
  }
  return { content: built.content, state: s };
}

const unit = (id: string): Unit => ({ id }) as Unit;
const ability = (over: Partial<AbilityDef>): AbilityDef => ({ id: 'a', name: 'A', desc: 'Does a thing.', target: 'enemy', range: 1, cooldown: 0, effects: [], ...over });
const choice = (over: Partial<ClashChoice> & { id: string }): ClashChoice => ({ ability: ability({ id: over.id, name: over.id }), aim: 'strike', open: true, wait: 0, ...over });

/** A scene with two enemies in reach and a bar of three abilities. */
function scene(over: Partial<ClashScene> = {}): ClashScene {
  return {
    missionTitle: 'The Ford',
    turn: 3,
    maxTurns: 16,
    hero: { name: 'Mark', hp: 20, maxHp: 33, down: false, statuses: [], caster: true },
    foe: { name: 'Brigand 1', title: 'Brigand', kind: 'brigand', hp: 10, maxHp: 21, role: 'damage', shape: 'triangle', boss: false, down: false, distance: 1, statuses: [] },
    banner: '#000',
    terrain: undefined,
    others: 1,
    choices: [
      { ...choice({ id: 'bolt' }), ability: ability({ id: 'bolt', name: 'Arcane Bolt', desc: 'A dart.', effects: [{ kind: 'damage', amount: 9, dtype: 'arcane' }] }), damage: 9 },
      { ...choice({ id: 'burst', open: false, closed: 'cooldown', wait: 2 }), ability: ability({ id: 'burst', name: 'Ember Burst', cooldown: 4, effects: [{ kind: 'damage', amount: 20, dtype: 'fire' }] }) },
      { ...choice({ id: 'shake', aim: 'guard', left: 1 }), ability: ability({ id: 'shake', name: 'Shake It Off', target: 'self', charges: 1, effects: [{ kind: 'cleanse', amount: 1 }] }) },
    ],
    targets: [
      { id: 'e1', name: 'Brigand 1', kind: 'brigand', role: 'damage', boss: false, hp: 10, maxHp: 21, distance: 1, taunts: false, on: true },
      { id: 'e2', name: 'Raider <Captain>', kind: 'raider-captain', role: 'tank', boss: false, hp: 18, maxHp: 26, distance: 2, taunts: true, on: false },
    ],
    slot: 'bolt',
    facing: true,
    over: false,
    stunned: false,
    ...over,
  };
}

const count = (html: string, part: string): number => html.split(part).length - 1;

describe('the action bar and the enemies within reach', () => {
  it('turns from one enemy to the next and round again, and costs nothing', () => {
    const foes = [unit('a'), unit('b'), unit('c')];
    expect(cycleFoe(foes, 'a')?.id).toBe('b');
    expect(cycleFoe(foes, 'c')?.id).toBe('a');
    expect(cycleFoe(foes, 'a', -1)?.id).toBe('c');
    // An enemy that has fallen out of the list gives way to the first in it.
    expect(cycleFoe(foes, 'gone')?.id).toBe('a');
    expect(cycleFoe([unit('a')], 'a')?.id).toBe('a');
    expect(cycleFoe([], 'a')).toBeUndefined();
  });

  it('starts the bar on the first strike that is ready', () => {
    expect(firstChoice([choice({ id: 'guard', aim: 'guard' }), choice({ id: 'shut', open: false, closed: 'cooldown' }), choice({ id: 'strike' })])?.ability.id).toBe('strike');
    expect(firstChoice([choice({ id: 'guard', aim: 'guard' }), choice({ id: 'shut', open: false, closed: 'range' })])?.ability.id).toBe('guard');
    expect(firstChoice([choice({ id: 'shut', open: false, closed: 'stunned' })])).toBeUndefined();
  });

  it('offers every enemy within reach, and a choice against each of them', () => {
    // A wizard reaches far, so more than one raider comes within reach in the first mission.
    let found: { content: Content; state: GameState } | undefined;
    for (let seed = 1; seed <= 40 && !found; seed++) {
      const g = untilFacing('wizard', seed);
      if (clashFoes(g.content, g.state).length > 1) found = g;
    }
    expect(found).toBeDefined();
    const { content: c, state } = found!;
    const hero = heroOf(state)!;
    const foes = clashFoes(c, state);
    for (const foe of foes) {
      const first = firstChoice(clashChoices(c, state, hero, foe));
      expect(first?.aim).toBe('strike');
      expect(distance(hero.pos, foe.pos)).toBeLessThanOrEqual(Math.max(...template(c, hero).abilities.map((a) => a.range)) + 2);
    }
    // Turning round the whole list comes back to the start.
    let at = foes[0]!;
    for (let i = 0; i < foes.length; i++) at = cycleFoe(foes, at.id)!;
    expect(at.id).toBe(foes[0]!.id);
  });

  it('gives each ability a mark for what it does', () => {
    expect(glyphOf({ effects: [{ kind: 'damage', amount: 5, dtype: 'fire' }] })).toBe('fire');
    expect(glyphOf({ effects: [{ kind: 'slow', turns: 1 }, { kind: 'dot', amount: 2, turns: 2, dtype: 'frost' }] })).toBe('frost');
    expect(glyphOf({ effects: [{ kind: 'heal', amount: 5 }] })).toBe('heal');
    expect(glyphOf({ effects: [{ kind: 'shield', amount: 5, turns: 2 }] })).toBe('guard');
    expect(glyphOf({ effects: [{ kind: 'stun', turns: 1 }] })).toBe('control');
    expect(glyphOf({ effects: [{ kind: 'cleanse', amount: 1 }] })).toBe('other');
  });

  it('draws a slot for each ability and one to hold ground, with the chosen slot marked', () => {
    const html = viewClash(scene());
    expect(count(html, 'data-action="clash-slot"')).toBe(4);
    expect(html).toMatch(/class="clash-slot on"[^>]*data-id="bolt"[^>]*data-key="1"[^>]*aria-pressed="true"/);
    expect(html).toMatch(/aria-label="Arcane Bolt, about 9 damage\. Chosen\. Press again to use it\."/);
    // A slot on cooldown stays on the bar, shows its turns and can still be read.
    expect(html).toMatch(/class="clash-slot closed"[^>]*data-id="burst"[^>]*aria-pressed="false"/);
    expect(html).toContain('aria-label="Ember Burst, ready in 2 turns. Press to read it."');
    expect(html).toContain('<span class="cd" style="--cd:0.50" aria-hidden="true"><b>2</b></span>');
    expect(html).not.toMatch(/class="clash-slot[^"]*"[^>]*disabled/);
    // Uses left stand on the slot.
    expect(html).toContain('aria-label="Shake It Off, on yourself, 1 left. Press to read it."');
    expect(html).toMatch(/class="clash-slot hold"[^>]*data-id=""[^>]*data-key="0"/);
    // The chosen slot is told in full, with one button that uses it on the enemy in front.
    expect(html).toContain('<button class="primary clash-use" data-action="clash-pick" data-id="bolt" >Use Arcane Bolt on Brigand 1</button>');
  });

  it('will not use an ability that is not ready', () => {
    const html = viewClash(scene({ slot: 'burst', reading: true }));
    expect(html).toContain('data-id="burst" disabled>Ember Burst: ready in 2 turns</button>');
    expect(html).toContain('aria-label="Ember Burst, ready in 2 turns. Chosen."');
  });

  it('puts the slot just chosen before the last exchange, and the exchange first once it is fought', () => {
    const last = { dealt: 9, taken: 0, takenElsewhere: 0, healed: 0, onFoe: [], onHero: [], foeFell: false, foeYielded: false, heroFell: false, missed: false };
    const fought = viewClash(scene({ last, lastName: 'Brigand 2' }));
    expect(fought.indexOf('clash-bar')).toBeLessThan(fought.indexOf('clash-log'));
    expect(fought.indexOf('clash-log')).toBeLessThan(fought.indexOf('clash-tip'));
    // The exchange names the enemy it was fought against, though the commander has turned to another.
    expect(fought).toContain('You struck Brigand 2 for 9.');
    const reading = viewClash(scene({ last, lastName: 'Brigand 2', reading: true }));
    expect(reading.indexOf('clash-bar')).toBeLessThan(reading.indexOf('clash-tip'));
    expect(reading.indexOf('clash-tip')).toBeLessThan(reading.indexOf('clash-log'));
  });

  it('shows a frame for each enemy within reach, with the one in front marked and every name made safe', () => {
    const html = viewClash(scene());
    expect(count(html, 'data-action="clash-target"')).toBe(2);
    expect(html).toMatch(/class="clash-target on" data-action="clash-target" data-id="e1" aria-pressed="true"/);
    expect(html).toMatch(/class="clash-target" data-action="clash-target" data-id="e2" aria-pressed="false"/);
    expect(html).toContain('Raider &lt;Captain&gt;');
    expect(html).not.toContain('Raider <Captain>');
    expect(html).toContain('18 of 26 HP, 2 hexes off');
    expect(html).toContain('Taunts you');
    // With nobody else to turn to, there are no frames.
    expect(viewClash(scene({ targets: [scene().targets[0]!] }))).not.toContain('clash-target');
  });

  it('holds ground from its own slot, and says so when the commander is stunned', () => {
    const html = viewClash(scene({ slot: '', stunned: true }));
    expect(html).toMatch(/class="clash-slot hold on"[^>]*aria-pressed="true"/);
    expect(html).toContain('<button class="primary clash-use" data-action="clash-pick" data-id="">Hold your ground</button>');
    expect(html).toContain('You are stunned.');
  });

  it('offers the next enemy when the one in front is finished, and no bar', () => {
    const done = scene({ facing: false, next: { id: 'e2', name: 'Brigand 2' }, foe: { ...scene().foe, down: true, hp: 0 }, targets: [{ ...scene().targets[1]!, name: 'Brigand 2' }] });
    const html = viewClash(done);
    expect(html).not.toContain('clash-bar');
    expect(html).toContain('<button class="primary" data-action="clash-target" data-id="e2">Face Brigand 2</button>');
  });
});
