import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, suggestedParty } from '../../../src/game/core/character';
import { clashChoices, clashFoes, clashFriends, clashOrder, clashOrders, cycleFoe, exchangeOf, firstChoice, friendInNeed, heroOf, type ClashChoice } from '../../../src/game/core/clash';
import { readyHero } from '../../../src/game/core/duel';
import { createGame, resolveTurn, template, type Content } from '../../../src/game/core/game';
import { distance } from '../../../src/game/core/hex';
import type { AbilityDef, GameState, Unit } from '../../../src/game/core/types';
import { exchangeLines, glyphOf, viewClash, type ClashScene } from '../../../src/game/ui/clash';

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
    friends: [],
    friend: { name: 'Mark', you: true },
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

  describe('aid for the party', () => {
    /** A cleric facing an enemy, with a companion hurt and close by. */
    function cleric(): { content: Content; state: GameState; hero: Unit; foe: Unit; hurt: Unit } {
      for (let seed = 1; seed <= 60; seed++) {
        const g = untilFacing('cleric', seed);
        const hero = heroOf(g.state);
        const foe = clashFoes(g.content, g.state)[0];
        if (!hero || !foe) continue;
        const reach = Math.max(0, ...clashChoices(g.content, g.state, hero, foe).filter((c) => c.aim === 'aid').map((c) => c.ability.range));
        const near = clashFriends(g.state).find((f) => f.id !== hero.id && distance(hero.pos, f.pos) <= reach);
        if (!near) continue;
        const state = structuredClone(g.state);
        const hurt = state.units.find((u) => u.id === near.id)!;
        hurt.hp = Math.max(1, Math.floor(hurt.maxHp / 3));
        return { content: g.content, state, hero: heroOf(state)!, foe: state.units.find((u) => u.id === foe.id)!, hurt };
      }
      throw new Error('no seed put a companion within the cleric\'s reach');
    }

    it('lists the commander first and then everyone on their side who stands', () => {
      const { state, hero } = cleric();
      const friends = clashFriends(state);
      expect(friends[0]!.id).toBe(hero.id);
      expect(friends.length).toBeGreaterThan(1);
      expect(friends.every((f) => f.side === 'player' && f.state !== 'fallen')).toBe(true);
      expect(new Set(friends.map((f) => f.id)).size).toBe(friends.length);
    });

    it('turns to the friend who is most hurt, and to the commander when nobody is', () => {
      const { content: c, state, hero, hurt } = cleric();
      expect(friendInNeed(c, state, hero).id).toBe(hurt.id);
      hurt.hp = hurt.maxHp;
      for (const u of state.units) if (u.side === 'player') u.hp = u.maxHp;
      expect(friendInNeed(c, state, hero).id).toBe(hero.id);
    });

    it('opens an aid for a friend within reach and closes it for one too far', () => {
      const { content: c, state, hero, foe, hurt } = cleric();
      const aid = clashChoices(c, state, hero, foe, hurt).filter((x) => x.aim === 'aid');
      expect(aid.length).toBeGreaterThan(0);
      expect(aid.some((x) => x.open)).toBe(true);
      // With no friend named, the aid is for the commander, who is always within their own reach.
      expect(clashChoices(c, state, hero, foe).filter((x) => x.aim === 'aid').every((x) => x.open || x.closed !== 'range')).toBe(true);
      hurt.pos = { q: hero.pos.q + 40, r: hero.pos.r };
      expect(clashChoices(c, state, hero, foe, hurt).filter((x) => x.aim === 'aid').every((x) => !x.open && x.closed === 'range')).toBe(true);
    });

    it('heals the chosen friend by the ordinary rules, in one ordinary turn', () => {
      const { content: c, state, hero, foe, hurt } = cleric();
      const heal = clashChoices(c, state, hero, foe, hurt).find((x) => x.aim === 'aid' && x.open && x.ability.effects.some((e) => e.kind === 'heal'))!;
      expect(heal).toBeDefined();
      const order = clashOrder(hero, foe, heal, hurt);
      expect(order).toEqual({ unitId: hero.id, path: [], abilityId: heal.ability.id, targetId: hurt.id });
      // Everyone else holds still, so nothing but the heal and the enemy's blows change the friend.
      const still = state.units.filter((u) => u.side === 'player' && u.id !== hero.id).map((u) => ({ unitId: u.id, path: [] }));
      const orders = clashOrders(c, state, order, still);
      expect(orders.find((o) => o.unitId === hero.id)).toEqual(order);
      const { events } = resolveTurn(c, state, orders, planOrders(c, state, 'enemy', 'normal'));
      const x = exchangeOf(events, hero.id, foe.id, hurt.id);
      expect(x.aid).toBeDefined();
      expect(x.aid!.lost).toBe(false);
      expect(x.aid!.healed).toBeGreaterThan(0);
      expect(exchangeLines(x, foe.name, undefined, hurt.name)[0]).toBe(`You healed ${hurt.name} for ${x.aid!.healed}.`);
      // The same turn read with no friend named says nothing of aid.
      expect(exchangeOf(events, hero.id, foe.id).aid).toBeUndefined();
    });

    it('says so when the aid did not arrive, or did nothing to count', () => {
      const lost = exchangeOf([{ t: 'out-of-range', unitId: 'h', abilityId: 'a', targetId: 'f' }], 'h', 'e', 'f');
      expect(lost.aid?.lost).toBe(true);
      expect(lost.missed).toBe(false);
      expect(exchangeLines(lost, 'Brigand', undefined, 'Becks')[0]).toBe('Your aid did not reach Becks.');
      const gone = exchangeOf([{ t: 'target-gone', unitId: 'h', abilityId: 'a', targetId: 'f' }], 'h', 'e', 'f');
      expect(gone.aid?.lost).toBe(true);
      const shield = exchangeOf([{ t: 'status', targetId: 'f', kind: 'shield', turns: 2 }], 'h', 'e', 'f');
      expect(exchangeLines(shield, 'Brigand', undefined, 'Becks')[0]).toBe('Becks is now shielded.');
      expect(exchangeLines(exchangeOf([], 'h', 'e', 'f'), 'Brigand', undefined, 'Becks')[0]).toBe('You turned to help Becks.');
      // Aid for the commander themselves is told as their own healing, as before.
      const self = exchangeOf([{ t: 'heal', sourceId: 'h', targetId: 'h', amount: 5 }], 'h', 'e', 'h');
      expect(self.aid).toBeUndefined();
      expect(self.healed).toBe(5);
    });

    it('shows the party in frames when the commander has aid to give, and tells whom an aid is for', () => {
      const mend = { ...choice({ id: 'mend', aim: 'aid' }), ability: ability({ id: 'mend', name: 'Mend', target: 'ally', range: 2, effects: [{ kind: 'heal', amount: 12 }] }), heal: 8 };
      const ward = { ...choice({ id: 'ward', aim: 'aid' }), ability: ability({ id: 'ward', name: 'Ward', target: 'ally', range: 2, effects: [{ kind: 'shield', amount: 6, turns: 2 }] }) };
      const friends = [
        { id: 'h', name: 'Mark', you: true, hp: 30, maxHp: 33, distance: 0, on: false, face: '<i></i>' },
        { id: 'f', name: 'Becks <b>', you: false, hp: 9, maxHp: 28, distance: 2, on: true, face: '<i></i>' },
      ];
      const html = viewClash(scene({ choices: [...scene().choices, mend, ward], friends, friend: { name: 'Becks <b>', you: false }, slot: 'mend' }));
      expect(count(html, 'data-action="clash-friend"')).toBe(2);
      expect(html).toMatch(/class="clash-target clash-friend on" data-action="clash-friend" data-id="f" aria-pressed="true"/);
      expect(html).toContain('30 of 33 HP, you');
      expect(html).toContain('9 of 28 HP, 2 hexes off');
      expect(html).toContain('Becks &lt;b&gt;');
      expect(html).not.toContain('Becks <b>');
      expect(html).toContain('aria-label="Mend, about 8 healing for Becks &lt;b&gt;. Chosen. Press again to use it."');
      expect(html).toContain('>Use Mend on Becks &lt;b&gt;</button>');
      expect(html).toContain('aria-label="Ward, on Becks &lt;b&gt;. Press to read it."');
      expect(html).toContain('F turns to the next friend.');
      // Turned to themselves, the words say so.
      const own = viewClash(scene({ choices: [{ ...mend, heal: 0 }], friends, friend: { name: 'Mark', you: true }, slot: 'mend' }));
      expect(own).toContain('you are at full health');
      expect(own).toContain('>Use Mend on yourself</button>');
      // A friend too far for the aid closes its slot and says who is out of reach.
      const far = viewClash(scene({ choices: [{ ...mend, open: false, closed: 'range' as const }], friends, friend: { name: 'Becks', you: false }, slot: 'mend' }));
      expect(far).toContain('disabled>Mend: Becks is out of reach</button>');
      // A commander with no aid to give has no party frames.
      expect(viewClash(scene())).not.toContain('clash-friend');
    });
  });
});
