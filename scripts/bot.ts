/**
 * Bot-versus-bot win rates. A competent bot takes the player's seat.
 * Targets: easy 80%+, normal 55-70%, hard 35-50%.
 * Usage: npm run bot [-- runs]
 */
import { planOrders } from '../src/game/core/ai';
import { createGame, resolveTurn } from '../src/game/core/game';
import type { Difficulty } from '../src/game/core/types';
import { buildBattle, quickStartSheet } from '../src/game/core/character';
import { content as baseContent, gameData, missions } from '../src/game/config';

const runs = Number(process.argv[2] ?? 200);
const TARGET: Record<Difficulty, [number, number]> = { easy: [80, 100], normal: [55, 70], hard: [35, 50] };
let failed = false;

for (const mission of missions) {
  for (const diff of ['easy', 'normal', 'hard'] as Difficulty[]) {
    let wins = 0;
    let turns = 0;
    // The player's seat fields the Quick start hero, as a first-time player would.
    const { content, opts } = buildBattle(baseContent, gameData, mission, quickStartSheet('Mark'));
    for (let seed = 1; seed <= runs; seed++) {
      let s = createGame(mission, content, diff, seed * 7919, opts);
      while (s.outcome === 'ongoing') {
        s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal', 1), planOrders(content, s, 'enemy', diff)).state;
      }
      if (s.outcome === 'victory') wins++;
      turns += s.turn - 1;
    }
    const rate = (100 * wins) / runs;
    const [lo, hi] = TARGET[diff];
    const ok = rate >= lo && rate <= hi;
    if (!ok) failed = true;
    console.log(`${mission.id.padEnd(22)} ${diff.padEnd(6)} win ${rate.toFixed(1).padStart(5)}%  avg turns ${(turns / runs).toFixed(1)}  target ${lo}-${hi}%  ${ok ? 'OK' : 'OUTSIDE'}`);
  }
}
process.exitCode = failed ? 1 : 0;
