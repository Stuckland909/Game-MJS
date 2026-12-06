/**
 * Sizes the enemy host for a class on each mission, so a competent bot in the player's seat wins about as
 * often as the targets ask: 62% on normal and 42% on hard. It searches the enemy HP multiplier for each
 * mission (enemy damage where the mission is tuned that way) and prints the entries. With --write it puts them in the mission files.
 * Usage: npx vite-node scripts/tune.ts -- --class=rogue,monk [runs] [m9] [--write] [--polish] [--lever=dmg] [--blocks=0,5000,9000]
 * --polish starts from the entries already in the mission and nudges those outside the band.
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
const polish = args.includes('--polish');
const AIM: Record<'normal' | 'hard', number> = { normal: 62, hard: 42 };
const BAND: Record<'normal' | 'hard', [number, number]> = { normal: [57, 68], hard: [37, 48] };

/** With --blocks=0,5000,9000 a value is measured on several blocks of seeds and the mean is used. One block of a hundred battles can sit ten points off. */
const blocks = flag('blocks')?.split(',').map(Number) ?? [9000];

type Lever = 'enemyHpByClass' | 'enemyDamageByClass';
/** A mission that already sizes its enemy by damage alone, such as a hold-out, is tuned by damage. The rest by HP. */
const forced = flag('lever');
const leverOf = (m: MissionData): Lever => (forced === 'dmg' || (!forced && !m.enemyHpByClass && m.enemyDamageByClass) ? 'enemyDamageByClass' : 'enemyHpByClass');

function rate(mission: MissionData, classId: string, diff: Difficulty, x: number | undefined, n: number, offset = 0): number {
  const lever = leverOf(mission);
  const m: MissionData = x === undefined ? mission : { ...mission, [lever]: { ...(mission[lever] ?? {}), [classId]: { ...(mission[lever]?.[classId] ?? {}), [diff]: x } } };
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

/** The multiplier whose win rate sits nearest the aim. A stronger enemy never helps the player, so the search halves a bracket. */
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

const pooled = (mission: MissionData, classId: string, diff: Difficulty, x: number | undefined): number => blocks.reduce((sum, b) => sum + rate(mission, classId, diff, x, runs, b), 0) / blocks.length;

/**
 * A second pass over entries already in the mission. Some missions are steep: a hundredth of enemy HP can move the
 * win rate by nine points. So this walks from the entry towards the aim until two values bracket it, halves the
 * bracket down to a hundredth, and keeps the value that landed nearest. Every value is measured on the same seeds.
 */
function settle(mission: MissionData, classId: string, diff: 'normal' | 'hard'): { hp: number; rate: number } {
  const aim = AIM[diff];
  const seen: { hp: number; rate: number }[] = [];
  const at = (x: number): { hp: number; rate: number } => {
    const hp = Math.max(0.15, Math.round(x * 100) / 100);
    const hit = seen.find((s) => s.hp === hp);
    if (hit) return hit;
    const point = { hp, rate: pooled(mission, classId, diff, hp) };
    seen.push(point);
    return point;
  };
  let cur = at(mission[leverOf(mission)]?.[classId]?.[diff] ?? 1);
  if (Math.abs(cur.rate - aim) <= 6) return cur;
  let prev = cur;
  let step = 0.03;
  for (let i = 0; i < 7; i++) {
    prev = cur;
    cur = at(cur.hp + (cur.rate > aim ? step : -step));
    if ((prev.rate - aim) * (cur.rate - aim) <= 0 || cur.hp === prev.hp) break;
    step *= 1.6;
  }
  if ((prev.rate - aim) * (cur.rate - aim) <= 0) {
    let [soft, stiff] = prev.rate > cur.rate ? [prev, cur] : [cur, prev];
    while (Math.abs(stiff.hp - soft.hp) > 0.011) {
      const mid = at((soft.hp + stiff.hp) / 2);
      if (mid.rate > aim) soft = mid;
      else stiff = mid;
    }
  }
  return seen.reduce((a, b) => (Math.abs(b.rate - aim) < Math.abs(a.rate - aim) ? b : a));
}

const grid = flag('grid')?.split(',').map(Number);
if (grid) {
  // A plain table of win rates over a list of multipliers, on two blocks of seeds, to see how steep a mission is.
  for (const mission of missions.filter((m) => !only || m.id.startsWith(only))) {
    for (const classId of classes) {
      for (const diff of ['normal', 'hard'] as const) {
        const cells = grid.map((x) => `x${x.toFixed(2)} ${rate(mission, classId, diff, x, runs, 5000).toFixed(0)}/${rate(mission, classId, diff, x, runs, 9000).toFixed(0)}`);
        console.log(`${mission.id.padEnd(30)} ${classId.padEnd(8)} ${diff.padEnd(6)} ${cells.join('   ')}`);
      }
    }
  }
  process.exit(0);
}

const dir = new URL('../src/game/config/missions/', import.meta.url);
const files = readdirSync(dir).filter((f) => /^m\d+-.*\.json$/.test(f));
for (const mission of missions.filter((m) => !only || m.id.startsWith(only))) {
  const file = files.find((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { id: string }).id === mission.id);
  for (const classId of classes) {
    const normal = (polish ? settle : search)(mission, classId, 'normal');
    const hard = (polish ? settle : search)(mission, classId, 'hard');
    // A second block of seeds, so the number printed is an honest check and not the search's own luck.
    const check = { easy: rate({ ...mission }, classId, 'easy', undefined, runs, 5000), normal: polish && blocks.length > 1 ? normal.rate : rate(mission, classId, 'normal', normal.hp, runs, 5000), hard: polish && blocks.length > 1 ? hard.rate : rate(mission, classId, 'hard', hard.hp, runs, 5000) };
    // Easy should be won at least four times in five. Where it is not, the enemy is thinned until it is.
    let easy: number | undefined;
    if (check.easy < 85) {
      for (const x of [0.9, 0.8, 0.7, 0.6, 0.5]) {
        const r = rate(mission, classId, 'easy', x, runs, 5000);
        if (r >= 88 || x === 0.5) {
          easy = x;
          check.easy = r;
          break;
        }
      }
    }
    console.log(`${mission.id.padEnd(30)} ${classId.padEnd(8)} ${leverOf(mission) === 'enemyHpByClass' ? 'hp ' : 'dmg'} normal x${normal.hp.toFixed(2)} -> ${check.normal.toFixed(0)}%   hard x${hard.hp.toFixed(2)} -> ${check.hard.toFixed(0)}%   easy ${easy === undefined ? '' : `x${easy.toFixed(2)} -> `}${check.easy.toFixed(0)}%`);
    if (write && file) {
      const raw = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Partial<Record<Lever, Record<string, Record<string, number>>>>;
      raw[leverOf(mission)] = { ...(raw[leverOf(mission)] ?? {}), [classId]: { normal: normal.hp, hard: hard.hp, ...(easy === undefined ? {} : { easy }) } };
      writeFileSync(new URL(file, dir), `${JSON.stringify(raw, null, 2)}\n`);
    }
  }
}
