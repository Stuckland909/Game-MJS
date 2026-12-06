/**
 * Sizes the enemy host for a class on each mission, so a competent bot in the player's seat wins about as
 * often as the targets ask: 62% on normal and 42% on hard. It searches the enemy HP multiplier for each
 * mission and prints the entries for `enemyHpByClass`. With --write it puts them in the mission files.
 * Usage: npx vite-node scripts/tune.ts -- --class=rogue,monk [runs] [m9] [--write]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { planOrders } from '../src/game/core/ai';
import { readyHero } from '../src/game/core/duel';
import { createGame, resolveTurn } from '../src/game/core/game';
import { buildBattle, suggestedParty } from '../src/game/core/character';
import type { MissionData } from '../src/game/core/schemas';
import type { Difficulty } from '../src/game/core/types';
import { content as baseContent, gameData, missions } from '../src/game/config';

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const classes = (flag('class') ?? '').split(',').filter(Boolean);
const runs = Number(args.find((a) => /^\d+$/.test(a)) ?? 120);
const only = args.find((a) => /^m\d/.test(a));
const write = args.includes('--write');
const AIM: Record<'normal' | 'hard', number> = { normal: 62, hard: 42 };
const BAND: Record<'normal' | 'hard', [number, number]> = { normal: [57, 68], hard: [37, 48] };

function rate(mission: MissionData, classId: string, diff: Difficulty, hp: number | undefined, n: number, offset = 0): number {
  const m: MissionData = hp === undefined ? mission : { ...mission, enemyHpByClass: { ...(mission.enemyHpByClass ?? {}), [classId]: { ...(mission.enemyHpByClass?.[classId] ?? {}), [diff]: hp } } };
  const hero = readyHero(gameData, classId, m.level, 'Mark');
  const { content, opts } = buildBattle(baseContent, gameData, m, hero, suggestedParty(baseContent, gameData, m, hero));
  let wins = 0;
  for (let seed = 1; seed <= n; seed++) {
    let s = createGame(m, content, diff, (seed + offset) * 7919, opts);
    while (s.outcome === 'ongoing') s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal', 1), planOrders(content, s, 'enemy', diff)).state;
    if (s.outcome === 'victory') wins++;
  }
  return (100 * wins) / n;
}

/** The multiplier whose win rate sits nearest the aim. More enemy HP never helps the player, so the search halves a bracket. */
function search(mission: MissionData, classId: string, diff: 'normal' | 'hard'): { hp: number; rate: number } {
  let lo = 0.2;
  let hi = 3;
  let best = { hp: 1, rate: -1 };
  for (let i = 0; i < 8; i++) {
    const mid = Math.round(((lo + hi) / 2) * 100) / 100;
    const r = rate(mission, classId, diff, mid, runs);
    if (best.rate < 0 || Math.abs(r - AIM[diff]) < Math.abs(best.rate - AIM[diff])) best = { hp: mid, rate: r };
    if (r >= BAND[diff][0] && r <= BAND[diff][1] && Math.abs(r - AIM[diff]) <= 3) break;
    if (r > AIM[diff]) lo = mid;
    else hi = mid;
  }
  return best;
}

const dir = new URL('../src/game/config/missions/', import.meta.url);
const files = readdirSync(dir).filter((f) => /^m\d+-.*\.json$/.test(f));
for (const mission of missions.filter((m) => !only || m.id.startsWith(only))) {
  const file = files.find((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { id: string }).id === mission.id);
  for (const classId of classes) {
    const normal = search(mission, classId, 'normal');
    const hard = search(mission, classId, 'hard');
    // A second block of seeds, so the number printed is an honest check and not the search's own luck.
    const check = { easy: rate({ ...mission }, classId, 'easy', undefined, runs, 5000), normal: rate(mission, classId, 'normal', normal.hp, runs, 5000), hard: rate(mission, classId, 'hard', hard.hp, runs, 5000) };
    console.log(`${mission.id.padEnd(30)} ${classId.padEnd(8)} normal x${normal.hp.toFixed(2)} -> ${check.normal.toFixed(0)}%   hard x${hard.hp.toFixed(2)} -> ${check.hard.toFixed(0)}%   easy ${check.easy.toFixed(0)}%`);
    if (write && file) {
      const raw = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as { enemyHpByClass?: Record<string, Record<string, number>> };
      raw.enemyHpByClass = { ...(raw.enemyHpByClass ?? {}), [classId]: { normal: normal.hp, hard: hard.hp } };
      writeFileSync(new URL(file, dir), `${JSON.stringify(raw, null, 2)}\n`);
    }
  }
}
