# Stage 3: live play and the online board

Status: built behind a feature flag. Nothing is deployed. Switching it on needs Matt's Cloudflare account and sign-off. The steps are in `docs/runbooks/stage3.md`.

## What it is

- An online board. A player sends a score code. The server fights the battle again from the orders in the code and stores the score only if the replay wins with the same total.
- Live rooms. Up to four players join a room with a six-character code. Each sealed turn of a duel, a shared command or a warband goes to the other players the moment it is sealed. This is play by post with the post office removed: the same codes, the same checks on arrival, no link to copy.

## Parts

| Part | Where | Job |
| --- | --- | --- |
| Rules | `server/src/api.ts` | Every route, check and limit. Knows nothing of Cloudflare. |
| Adapter | `server/src/worker.ts` | Worker entry, the D1 store, the `Room` Durable Object, the daily sweep. |
| Schema | `server/schema.sql` | Five tables: players, scores, codes, hits, audit. |
| Client | `src/game/ui/online.ts` | The panel on the play by post screen. Off without `VITE_ONLINE_API`. |
| Tests | `tests/server/api.test.ts`, `server/smoke.ts`, `e2e/online.spec.ts` | 17 rule tests, 16 checks against the running server, 1 flag-off test. |

The server imports the game's own rules from `src/game/core`, so the replay on the server is the same code as the battle on the device.

## Routes

| Route | Auth | What it does |
| --- | --- | --- |
| `GET /api/health` | none | Says the server is up and names the rules edition. |
| `POST /api/register` `{name}` | none | Makes a player with a first name. Returns a signed token good for 180 days. |
| `POST /api/scores` `{code}` | token | Replays the battle. Stores the player's best for that battle. |
| `GET /api/board?mission=&difficulty=&week=` | none | The top 50 for one battle. |
| `DELETE /api/me` | token | Removes the player and their scores. |
| `GET /api/room/<code>?t=<token>` | token | WebSocket to a live room. |

## The security checklist

Authentication
- A token is `playerId.expiry.signature`. The signature is HMAC-SHA256 over the first two parts with a secret that lives only on the server. It is checked in constant time by the platform's own verify call.
- There are no passwords, emails or cookies. A token names a player on one device. Losing the device loses the name, and the player joins again.
- A token whose player has been removed opens nothing.
- A WebSocket cannot carry a header from a browser, so a room takes the token in the query string. The Worker reads it and passes only the player id to the room.

Input validation
- Every body and query passes a zod schema before use. Unknown fields are refused. Bodies over 70,000 characters are refused before parsing.
- A name is 1 to 20 letters, with a hyphen, apostrophe or space inside. First names only.
- A score code goes through the same `confirmScore` the game uses for a code that arrives by hand: schema, rules edition, a legal commander, a legal party, then the replay.
- A room has four seats. A fifth player is turned away. A room passes on duel, co-op and warband codes only. A score code, plain text or an oversized message closes the socket.
- The client checks every answer from the server against a schema and escapes every string it draws.

Rate limiting
- Counted in the database in fixed windows. Registration: 12 an hour for one address, so that six players in one house can each sign in on two devices. Scores: 20 an hour for one player and 40 an hour for one address. Board: 120 a minute for one address. Rooms: 30 joins an hour for one player. Removal: 5 an hour for one address.
- A room seat may send 6 messages in 10 seconds and 400 in all. A four-seat warband sends about one code for each seal, so a long battle is a few hundred messages in all, shared among the seats.
- If the count cannot be read the request is refused.

Audit logging
- Every registration, score accepted or refused, room join, removal, limit hit and server fault writes one row: time, action, outcome, player id, a keyed hash of the address and a short detail.
- The log never holds an address, a token or a code. Rows are kept 90 days and swept daily.

Other
- Browsers are answered only from the origins listed in `ALLOWED_ORIGINS`. A room checks the Origin header by hand, because a WebSocket handshake is not covered by CORS.
- A code is accepted once, by its SHA-256. A second player cannot post another player's code after it is on the board. A player who gets hold of a code before its owner posts it could post it first. The board would then show the right score under the wrong first name. I left this, because codes are shared by hand between family.
- A fault never reaches the caller. The answer is "The server could not answer."
- Without a `TOKEN_SECRET` of 32 characters or more the server answers nothing.

## Data kept

- A first name, a random id and a creation time for each player.
- For each score: the battle, difficulty, total, the commander's name, class, specialisation and level, whether it was simulated, and the time.
- The hash of each code.
- No email, no address, no device details. `DELETE /api/me` removes a player's name and scores at once.

## Free-plan limits, checked on 5 December 2026

Read from the live pages on developers.cloudflare.com. Each line gives the page's own last-modified date.

| Product | Free limit | Page |
| --- | --- | --- |
| Workers | 100,000 requests a day. 10 ms CPU for one HTTP request. 128 MB memory. 50 subrequests. 100 Workers. 5 cron triggers. | `/workers/platform/limits/` (25 Nov 2026) |
| Workers Paid | 5 USD a month minimum. 10 million requests and 30 million CPU ms a month included. 30 s CPU by default, up to 5 min. | `/workers/platform/pricing/` (3 Dec 2026) |
| D1 | 5 million rows read a day. 100,000 rows written a day. 5 GB in all, 500 MB for one database. 10 databases. 50 queries for one request. Past a daily limit, queries fail until 00:00 UTC. | `/d1/platform/pricing/` (30 Oct 2026), `/d1/platform/limits/` (30 Nov 2026) |
| Durable Objects | On the free plan, SQLite-backed only. 100,000 requests a day. 13,000 GB-s a day. 5 GB in all. Incoming WebSocket messages count 20 to 1. Idle objects that can hibernate are not billed for duration. The same CPU limit for one invocation as any Worker. | `/durable-objects/platform/pricing/` and `/limits/` (13 Nov 2026) |
| Rate Limiting binding | Period of 10 or 60 seconds only. The page names no plan. | `/workers/runtime-apis/bindings/rate-limit/` (12 Nov 2026) |
| Pages Functions | Count toward the same 100,000 requests a day. Static files are free and uncounted. | `/pages/functions/pricing/` (3 Dec 2026) |

The Durable Objects limits page says 10 GB for one object in its table and 1 GB on the free plan in a footnote. A room stores at most four codes, the newest from each seat, so it does not matter here.

## The one thing that does not fit the free plan

The free plan gives one request 10 ms of CPU. Fighting a battle again costs more.

Measured here on Node 22, 30 battles each, the part the server does (the enemy's planning and the turns):

| Battle | Median | 90th | Worst |
| --- | --- | --- | --- |
| Mission 1, level 1 | 16 ms | 30 ms | 59 ms |
| Mission 7, level 20 | 34 ms | 48 ms | 64 ms |
| Mission 13, level 20 | 35 ms | 48 ms | 68 ms |

The local Cloudflare runtime does not enforce the CPU limit, so the smoke test passes there. On a deployed free Worker I expect most score submissions to be cut off.

The choices, for Matt:

1. Workers Paid, 5 USD a month. The server works as built. `wrangler.jsonc` already asks for 2 s of CPU, which the paid plan allows. This is my recommendation if the online board matters.
2. Stay free and run live rooms only. A room does no replay and fits in 10 ms. The board stays local, shared by score codes as it is today. To do this, leave `limits` out of `wrangler.jsonc` and hide the board part of the panel.
3. Stay free and let devices check each other. A score waits until two other players' games have fought it again. This breaks the brief's rule that the server replays every log, so I did not build it.

## A four-seat warband on the free plan

A room only relays. It never opens a battle, never replays one and never plans a move, so each message costs a few milliseconds of CPU, far under the 10 ms for one request. A room keeps the newest code from each seat, at most four rows, and deletes older ones. A late joiner receives up to four codes on coming in and merges them in the game.

The sums for one battle with four players: about twelve turns, one message from each seat for each seal, one for each seat taken and one when a room opens. Call it 60 incoming messages. They count 20 to 1 against the 100,000 requests a day, so about 3 requests. Messages sent out to the other seats are not counted. Each incoming message also writes one storage row. The burst limit stays at 6 messages in 10 seconds for each seat, which a seal a minute never reaches. A fifth player gets a refusal and the room is unchanged.

Everything else fits the free plan with room to spare. A family of ten playing every day is some hundreds of requests and rows.

## Why rate limits are counted in D1

The Rate Limiting binding offers windows of 10 or 60 seconds, is counted for each Cloudflare location and is approximate. The limits here are hourly and should be exact, so they are rows in D1. Each counted request writes one row. At family scale that is far inside 100,000 writes a day.

## What is not built

- Matchmaking. Two players agree a room code by message.
- A live duel that the server referees. The server passes codes. Each device replays what it is sent, as it does by post. A player cannot cheat the other by sending a false turn, because the receiving game rebuilds the battle from the orders.
- Scores for duels on the online board. The board holds missions, skirmishes, dungeon rooms and the Weekly Dispatch.
- Moderation tools. A row is removed by hand with `wrangler d1 execute`. The runbook shows how.
