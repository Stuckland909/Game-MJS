import { describe, expect, it } from 'vitest';
import { gameData } from '../../../src/game/config';
import { inHand, inHandTiles, inHandWords } from '../../../src/game/ui/hand';

const count = (html: string): number => (html.match(/<svg /g) ?? []).length;

describe('What a commander holds, drawn beside the portrait', () => {
  it('has a drawing for every weapon and for everything the other hand can carry', () => {
    for (const w of gameData.gear.weapons) expect(count(inHandTiles(w.id, 'none')), w.id).toBe(1);
    for (const o of gameData.gear.offhands.filter((x) => x.id !== 'none')) expect(count(inHandTiles('sword', o.id)), o.id).toBe(2);
  });

  it('draws one thing for a two-handed weapon, whatever the save says the other hand holds', () => {
    for (const w of gameData.gear.weapons.filter((x) => x.hands === 2)) expect(count(inHandTiles(w.id, 'shield')), w.id).toBe(1);
  });

  it('draws a second weapon for a commander who carries two', () => {
    expect(count(inHandTiles('dagger', 'dagger'))).toBe(2);
    expect(inHandWords('dagger', 'dagger')).toBe('Dagger in each hand');
    expect(inHandWords('axe', 'sword')).toBe('Axe and sword');
  });

  it('says what is held in plain words', () => {
    expect(inHandWords('axe', 'shield')).toBe('Axe and shield');
    expect(inHandWords('greataxe', 'none')).toBe('Two-handed axe');
    expect(inHandWords('hammer', 'none')).toBe('Hammer, in both hands');
    expect(inHandWords('sword', 'none')).toBe('Sword');
    expect(inHandWords('fists', 'none')).toBe('Bare hands');
  });

  it('draws nothing for gear the game does not know, and never passes a gear id through as markup', () => {
    const bad = '"><img src=x onerror=alert(1)>';
    expect(inHand(bad, 'none')).toBe('');
    expect(inHandTiles('sword', bad)).toBe(inHandTiles('sword', 'none'));
    expect(inHand('sword', bad)).not.toContain('<img');
    expect(inHand('sword', 'shield', { compact: true })).toContain('aria-label="In hand: Sword and shield"');
  });

  it('fetches nothing: every drawing is built in', () => {
    const all = gameData.gear.weapons.map((w) => inHandTiles(w.id, 'none')).join('') + gameData.gear.offhands.map((o) => inHandTiles('sword', o.id)).join('');
    expect(all).not.toMatch(/href|url\(|<image|src=/);
  });
});
