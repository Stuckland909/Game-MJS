import type { GameState } from './types';

/** The four ways of winning the Chronicler keeps count of. */
export const STYLES = ['deception', 'patience', 'boldness', 'mercy'] as const;
export type Style = (typeof STYLES)[number];

export const STYLE_TITLES: Record<Style, string> = {
  deception: 'the Deceiver',
  patience: 'the Patient',
  boldness: 'the Bold',
  mercy: 'the Merciful',
};

export const STYLE_NAMES: Record<Style, string> = {
  deception: 'deception',
  patience: 'patience',
  boldness: 'boldness',
  mercy: 'mercy',
};

/** Wins in one style before its title is awarded. */
export const STYLE_TITLE_AT = 2;

/**
 * Tag how a battle was won. One tag at most, and none when nothing stood out.
 * Mercy: at least a third of the enemy laid down arms.
 * Deception: the enemy struck at empty ground at least as often as it found a mark.
 * Boldness: won in the first two fifths of the time allowed.
 * Patience: nobody lost, and the win came in the second half of the time allowed.
 */
export function styleOf(state: GameState): Style | undefined {
  if (state.outcome !== 'victory') return undefined;
  const enemies = state.units.filter((u) => u.side === 'enemy' && !u.summonerId).length;
  const turns = Math.max(1, state.turn - 1);
  if (enemies > 0 && state.stats.enemySurrendered * 3 >= enemies) return 'mercy';
  const fooled = state.stats.enemyAttacksWasted;
  const found = state.stats.enemyAttacksLanded;
  if (fooled >= 3 && fooled >= found) return 'deception';
  if (turns <= Math.floor(state.maxTurns * 0.4)) return 'boldness';
  if (state.stats.playerLosses === 0 && turns > state.maxTurns / 2) return 'patience';
  return undefined;
}
