import type { AuditRow, BoardRow, Player, ScoreRow, Store, VisitRow } from './api';

/** A store held in memory. The tests use it, and it states plainly what the real store must do. */
export class MemoryStore implements Store {
  players = new Map<string, Player>();
  scores: ScoreRow[] = [];
  codes = new Set<string>();
  hits = new Map<string, number>();
  log: AuditRow[] = [];

  async addPlayer(p: Player): Promise<void> {
    this.players.set(p.id, p);
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    return this.players.get(id);
  }

  async removePlayer(id: string): Promise<void> {
    this.players.delete(id);
    this.scores = this.scores.filter((s) => s.playerId !== id);
  }

  async hit(bucket: string, key: string, windowStart: number): Promise<number> {
    const k = `${bucket}|${key}|${windowStart}`;
    const n = (this.hits.get(k) ?? 0) + 1;
    this.hits.set(k, n);
    return n;
  }

  async hasCode(codeHash: string): Promise<boolean> {
    return this.codes.has(codeHash);
  }

  async saveBest(row: ScoreRow): Promise<boolean> {
    this.codes.add(row.codeHash);
    const i = this.scores.findIndex((s) => s.playerId === row.playerId && s.missionId === row.missionId && s.difficulty === row.difficulty && s.week === row.week);
    if (i >= 0 && this.scores[i]!.total >= row.total) return false;
    if (i >= 0) this.scores[i] = row;
    else this.scores.push(row);
    return true;
  }

  async board(q: { missionId: string; difficulty: string; week: string; limit: number }): Promise<BoardRow[]> {
    return this.scores
      .filter((s) => s.missionId === q.missionId && s.difficulty === q.difficulty && s.week === q.week && this.players.has(s.playerId))
      .sort((a, b) => b.total - a.total || a.created - b.created)
      .slice(0, q.limit)
      .map((s) => ({ name: this.players.get(s.playerId)!.name, commander: s.commander, className: s.className, specialisation: s.specialisation, level: s.level, total: s.total, simulated: s.simulated, created: s.created }));
  }

  async audit(row: AuditRow): Promise<void> {
    this.log.push(row);
  }

  visitLog: VisitRow[] = [];

  async visit(row: VisitRow): Promise<void> {
    this.visitLog.push(row);
  }

  async visits(limit: number): Promise<VisitRow[]> {
    return [...this.visitLog].sort((a, b) => b.at - a.at).slice(0, limit);
  }
}
