/**
 * Bot-versus-bot win rates. A competent bot takes the player's seat.
 * Targets: easy 80%+, normal 55-70%, hard 35-50%.
 * Usage: npm run bot [-- runs]
 */
import { planOrders } from '../src/game/core/ai';
import { createGame, resolveTurn } from '../src/game/core/game';
import type { Difficulty } from '../src/game/core/types';
import { buildBattle, classOf, fitGear, suggestedParty, openOptions, quickStartSheet, talentTiers, validateSheet, type Sheet } from '../src/game/core/character';
import { content as baseContent, gameData, missions } from '../src/game/config';

const runs = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 200);
const TARGET: Record<Difficulty, [number, number]> = { easy: [80, 100], normal: [55, 70], hard: [35, 50] };
let failed = false;

// The player's seat fields each ready hero in turn, as a first-time player would.
const warrior: Sheet = { ...quickStartSheet('Mark'), classId: 'warrior', stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'soldier' };
fitGear(gameData, warrior);
const priest: Sheet = { ...quickStartSheet('Mark'), classId: 'priest', stats: { str: 2, agi: 6, vig: 6, int: 6, spi: 8, pre: 6 }, freeLean: ['spi', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'scholar' };
fitGear(gameData, priest);
const all = process.argv.includes('--parties');
// Heroes with the mission's own party, then other parties from the roster with the Quick start Wizard.
const heroes: [string, Sheet, string[] | undefined][] = [
  ['wizard', quickStartSheet('Mark'), undefined],
  ['warrior', warrior, undefined],
  ['priest', priest, undefined],
  ...(all
    ? ([
        ['wiz+maren', quickStartSheet('Mark'), ['justine', 'maren', 'kenny']],
        ['wiz+osric', quickStartSheet('Mark'), ['osric', 'ethan', 'kenny']],
        ['war+both', warrior, ['osric', 'maren', 'kenny']],
      ] as [string, Sheet, string[]][])
    : []),
];

/** The hero as a player would arrive at this mission: its level, the first specialisation and the first talent of each tier. */
function heroAt(base: Sheet, level: number): Sheet {
  const s: Sheet = { ...base, xp: (level - 1) * 100, talents: {} };
  if (level >= 10) {
    const spec = classOf(gameData, s).specs?.find((x) => x.available);
    if (spec) s.specId = spec.id;
  }
  fitGear(gameData, s);
  for (const tier of talentTiers(gameData, s)) {
    if (tier.level > level) continue;
    const pickOne = openOptions(gameData, s, tier)[0];
    if (pickOne) s.talents[String(tier.level)] = pickOne.id;
  }
  const problems = validateSheet(gameData, s);
  if (problems.length) throw new Error(`Bot hero breaks the rules: ${problems.join(' ')}`);
  return s;
}

const only = process.argv.slice(2).find((a) => a.startsWith('m'));
for (const mission of missions.filter((m) => !only || m.id.startsWith(only))) {
  for (const [heroName, sheet, party] of heroes) {
    for (const diff of ['easy', 'normal', 'hard'] as Difficulty[]) {
      let wins = 0;
      let turns = 0;
      const hero = heroAt(sheet, mission.level);
      const { content, opts } = buildBattle(baseContent, gameData, mission, hero, party ?? suggestedParty(baseContent, gameData, mission, hero));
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
      console.log(`${mission.id.padEnd(26)} ${heroName.padEnd(10)} ${diff.padEnd(6)} win ${rate.toFixed(1).padStart(5)}%  avg turns ${(turns / runs).toFixed(1)}  target ${lo}-${hi}%  ${ok ? 'OK' : 'OUTSIDE'}`);
    }
  }
}
process.exitCode = failed ? 1 : 0;
