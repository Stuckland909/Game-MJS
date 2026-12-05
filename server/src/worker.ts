import { DurableObject } from 'cloudflare:workers';
import { chronicler, content, findMission, gameData, missions } from '../../src/game/config';
import type { PostDeps } from '../../src/game/core/post';
import { admitToRoom, handleApi, relayable, ROOM_MAX_MESSAGES, ROOM_MIN_GAP_MS, type ApiEnv, type AuditRow, type BoardRow, type Player, type ScoreRow, type Store } from './api';

/**
 * The Cloudflare side of Stage 3: a Worker in front, a D1 database behind, and one Durable Object
 * for each live room. All the rules live in api.ts. This file only joins them to the platform.
 */
export interface Env {
  DB: D1Database;
  ROOM: DurableObjectNamespace<Room>;
  /** Set with `wrangler secret put TOKEN_SECRET`. At least 32 characters. */
  TOKEN_SECRET: string;
  /** The game's own address, or several divided by commas. Only these sites may call the server from a browser. */
  ALLOWED_ORIGINS: string;
}

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits, find: findMission };

const AUDIT_DAYS = 90;
const DAY = 86_400_000;

class D1Store implements Store {
  constructor(private readonly db: D1Database) {}

  async addPlayer(p: Player): Promise<void> {
    await this.db.prepare('INSERT INTO players (id, name, created) VALUES (?, ?, ?)').bind(p.id, p.name, p.created).run();
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    return (await this.db.prepare('SELECT id, name, created FROM players WHERE id = ?').bind(id).first<Player>()) ?? undefined;
  }

  async removePlayer(id: string): Promise<void> {
    await this.db.batch([this.db.prepare('DELETE FROM scores WHERE player_id = ?').bind(id), this.db.prepare('DELETE FROM players WHERE id = ?').bind(id)]);
  }

  async hit(bucket: string, key: string, windowStart: number): Promise<number> {
    const row = await this.db
      .prepare('INSERT INTO hits (bucket, key, window, n) VALUES (?, ?, ?, 1) ON CONFLICT (bucket, key, window) DO UPDATE SET n = n + 1 RETURNING n')
      .bind(bucket, key, windowStart)
      .first<{ n: number }>();
    // If the count cannot be read, the request is refused, not waved through.
    return row?.n ?? Number.MAX_SAFE_INTEGER;
  }

  async hasCode(codeHash: string): Promise<boolean> {
    return (await this.db.prepare('SELECT 1 AS seen FROM codes WHERE hash = ?').bind(codeHash).first()) !== null;
  }

  async saveBest(r: ScoreRow): Promise<boolean> {
    const [, saved] = await this.db.batch([
      this.db.prepare('INSERT OR IGNORE INTO codes (hash, created) VALUES (?, ?)').bind(r.codeHash, r.created),
      this.db
        .prepare(
          `INSERT INTO scores (player_id, mission_id, difficulty, week, total, commander, class_name, specialisation, level, simulated, created)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (player_id, mission_id, difficulty, week) DO UPDATE SET
             total = excluded.total, commander = excluded.commander, class_name = excluded.class_name, specialisation = excluded.specialisation,
             level = excluded.level, simulated = excluded.simulated, created = excluded.created
           WHERE excluded.total > scores.total`,
        )
        .bind(r.playerId, r.missionId, r.difficulty, r.week, r.total, r.commander, r.className, r.specialisation, r.level, r.simulated ? 1 : 0, r.created),
    ]);
    return (saved?.meta.changes ?? 0) > 0;
  }

  async board(q: { missionId: string; difficulty: string; week: string; limit: number }): Promise<BoardRow[]> {
    const out = await this.db
      .prepare(
        `SELECT p.name AS name, s.commander AS commander, s.class_name AS className, s.specialisation AS specialisation, s.level AS level, s.total AS total, s.simulated AS simulated, s.created AS created
         FROM scores s JOIN players p ON p.id = s.player_id
         WHERE s.mission_id = ? AND s.difficulty = ? AND s.week = ?
         ORDER BY s.total DESC, s.created ASC LIMIT ?`,
      )
      .bind(q.missionId, q.difficulty, q.week, q.limit)
      .all<Omit<BoardRow, 'simulated'> & { simulated: number }>();
    return out.results.map((r) => ({ ...r, simulated: r.simulated === 1 }));
  }

  async audit(row: AuditRow): Promise<void> {
    await this.db.prepare('INSERT INTO audit (at, action, ok, player_id, addr, detail) VALUES (?, ?, ?, ?, ?, ?)').bind(row.at, row.action, row.ok ? 1 : 0, row.playerId, row.addr, row.detail).run();
  }
}

const plain = (status: number, text: string): Response => new Response(JSON.stringify({ ok: false, error: text }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Without a proper secret no token can be trusted, so the server answers nothing.
    if (!env.TOKEN_SECRET || env.TOKEN_SECRET.length < 32) return plain(503, 'The server is not set up.');
    const api: ApiEnv = {
      store: new D1Store(env.DB),
      secret: env.TOKEN_SECRET,
      origins: (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
      addr: request.headers.get('CF-Connecting-IP') ?? 'unknown',
      now: () => Date.now(),
      deps,
    };
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/room/')) {
      if (request.headers.get('Upgrade') !== 'websocket') return plain(426, 'A room is reached by WebSocket.');
      const pass = await admitToRoom(request, api);
      if (pass instanceof Response) return pass;
      // The room hears only who came in. The token stops here.
      const inner = new Request(`https://room/${pass.code}`, { headers: { Upgrade: 'websocket', 'X-Player-Id': pass.player.id } });
      return env.ROOM.get(env.ROOM.idFromName(pass.code)).fetch(inner);
    }
    return handleApi(request, api);
  },

  /** The daily sweep: spent rate-limit windows and audit lines past their keep. */
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    const now = Date.now();
    await env.DB.batch([env.DB.prepare('DELETE FROM hits WHERE window < ?').bind(now - 2 * DAY), env.DB.prepare('DELETE FROM audit WHERE at < ?').bind(now - AUDIT_DAYS * DAY)]);
  },
} satisfies ExportedHandler<Env>;

interface Seat {
  id: string;
  last: number;
  sent: number;
}

/**
 * A live room: two seats, and play by post codes passed between them the moment they are sealed.
 * The room keeps the newest code, so a player whose phone slept gets it on coming back.
 * It uses the hibernation API, so an idle room costs nothing while both players think.
 */
export class Room extends DurableObject<Env> {
  override async fetch(request: Request): Promise<Response> {
    const id = request.headers.get('X-Player-Id') ?? '';
    if (request.headers.get('Upgrade') !== 'websocket' || !/^[a-f0-9]{32}$/.test(id)) return plain(400, 'Not a room request.');
    const open = this.ctx.getWebSockets();
    // A player who comes back takes their old seat. A third player is turned away.
    for (const ws of open) if ((ws.deserializeAttachment() as Seat | null)?.id === id) ws.close(1000, 'Joined again from another place.');
    const others = new Set(open.map((ws) => (ws.deserializeAttachment() as Seat | null)?.id).filter((x) => x && x !== id));
    if (others.size >= 2) return plain(409, 'That room is full.');
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, last: 0, sent: 0 } satisfies Seat);
    this.tell();
    const kept = await this.ctx.storage.get<{ from: string; text: string }>('last');
    if (kept && kept.from !== id) server.send(kept.text);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Say how many seats are taken. The game shows whether the other player is there. */
  private tell(): void {
    const seats = new Set(this.ctx.getWebSockets().map((ws) => (ws.deserializeAttachment() as Seat | null)?.id)).size;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(JSON.stringify({ t: 'seats', n: seats }));
      } catch {
        /* a closing socket is skipped */
      }
    }
  }

  override async webSocketMessage(ws: WebSocket, message: ArrayBuffer | string): Promise<void> {
    const seat = ws.deserializeAttachment() as Seat | null;
    const now = Date.now();
    if (!seat) return ws.close(1008, 'Unknown seat.');
    if (now - seat.last < ROOM_MIN_GAP_MS) return ws.close(1008, 'Too fast.');
    if (seat.sent >= ROOM_MAX_MESSAGES) return ws.close(1008, 'This room has passed all it will pass.');
    if (!relayable(message)) return ws.close(1008, 'Only play by post codes pass through a room.');
    ws.serializeAttachment({ id: seat.id, last: now, sent: seat.sent + 1 } satisfies Seat);
    await this.ctx.storage.put('last', { from: seat.id, text: message });
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === ws || (peer.deserializeAttachment() as Seat | null)?.id === seat.id) continue;
      peer.send(message);
    }
  }

  override async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason);
      else ws.close();
    } catch {
      /* already closed */
    }
    this.tell();
  }
}
