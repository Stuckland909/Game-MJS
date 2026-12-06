import type { GameEvent, GameState } from './types';

/**
 * A companion's own words. Each line is said once a battle at most, so a joke stays a joke.
 * The lines are written ahead of time in the roster file. Nothing here writes a line.
 */
export interface Voice {
  battleStart?: string | undefined;
  afterWin?: string | undefined;
  hold?: string | undefined;
  surrender?: string | undefined;
}

export interface Spoken {
  unitId: string;
  name: string;
  line: string;
}

/**
 * What the companions with a voice say over one resolved turn.
 * `said` holds what was spoken earlier in the battle. This adds to it.
 */
export function spokenLines(voices: Readonly<Record<string, Voice | undefined>>, before: GameState, after: GameState, events: readonly GameEvent[], said: Set<string>): Spoken[] {
  const out: Spoken[] = [];
  const say = (unitId: string, name: string, key: keyof Voice, line: string | undefined): void => {
    const k = `${unitId}:${key}`;
    if (!line || said.has(k)) return;
    said.add(k);
    out.push({ unitId, name, line });
  };
  for (const u of after.units) {
    const v = voices[u.templateId];
    const was = before.units.find((b) => b.id === u.id);
    if (!v || u.side !== 'player' || !was || was.state !== 'active') continue;
    if (before.turn === 1) say(u.id, u.name, 'battleStart', v.battleStart);
    if (u.state !== 'active') continue;
    const acted = events.some((e) => (e.t === 'move' || e.t === 'ability') && e.unitId === u.id);
    if (before.turn > 1 && !acted) say(u.id, u.name, 'hold', v.hold);
    const yielded = events.some((e) => e.t === 'surrender' && after.units.find((x) => x.id === e.unitId)?.side === 'enemy');
    if (yielded) say(u.id, u.name, 'surrender', v.surrender);
  }
  return out;
}

/** The word after a win, from a companion who took the field and still stands. */
export function winLine(voices: Readonly<Record<string, Voice | undefined>>, state: GameState): Spoken | undefined {
  if (state.outcome !== 'victory') return undefined;
  for (const u of state.units) {
    const line = voices[u.templateId]?.afterWin;
    if (line && u.side === 'player' && u.state === 'active') return { unitId: u.id, name: u.name, line };
  }
  return undefined;
}
