# Switching on Stage 3 (online board and live rooms)

Do not do this before reading `docs/stage3/DESIGN.md`, section "The one thing that does not fit the free plan". The online board needs the Workers Paid plan, 5 USD a month. Live rooms alone run on the free plan, and a room now seats four players for a warband.

Check each step against Cloudflare's current pages. Commands and menus change.

## Once

1. Install the tools in both folders: `npm install` in the main folder, then `cd server && npm install`. The Worker shares the game's rules, and those need `zod` and `lz-string` from the main folder. `npm run deploy` runs the main folder's install itself.
2. Sign in: `npx wrangler login`.
3. Make the database: `npx wrangler d1 create marks-gambit`. Copy the `database_id` it prints into `server/wrangler.jsonc`.
4. Make the tables: `npm run schema:remote`.
5. Make a secret of 40 or more random characters and keep it out of the repository: `openssl rand -base64 48 | npx wrangler secret put TOKEN_SECRET`.
6. In `server/wrangler.jsonc`, set `ALLOWED_ORIGINS` to the game's address, for example `https://marks-gambit.<account>.workers.dev`. No trailing slash. Several addresses are divided by commas.
7. `server/wrangler.jsonc` is set for the free plan and holds no CPU setting. On the paid plan only, add the `"limits"` line that its comment gives.
8. Deploy: `npm run deploy`. Note the address it prints, for example `https://marks-gambit-online.<account>.workers.dev`.
9. Check it from the repository root: `npx vite-node server/smoke.ts https://marks-gambit-online.<account>.workers.dev https://marks-gambit.<account>.workers.dev`. All 20 lines should say ok. The script registers four players, and registration is limited to 5 an hour for one address, so run it once an hour at most. On the free plan expect "a real win is replayed and stored" to fail.

## Turn the game's side on

1. The site's build command `npm run build:site` (in the top `package.json`) sets `VITE_ONLINE_API` to the Worker's address, with no trailing slash. Change the address there if the Worker's address changes.
2. Set the site's build command to `npm run build:site` in the Cloudflare dashboard (see `deploy.md`).
3. Push to `main` or redeploy. The play by post screen now shows the Online panel in place of the "Coming in the next expansion" card. With the address alone the panel offers live rooms, and the online board stays marked "Coming in the next expansion". This is the free plan setup.
4. For the online board, on the Workers Paid plan only: add `VITE_ONLINE_BOARD` with the value `on` under the site's Settings, Build, Build variables and secrets, then redeploy.

## The visit log (who played)

Added 14 December 2026, at Matt's word: "add a visit counter so I can see who played".

1. Pick a key of 16 or more characters that only you know, and set it on the server from `server/`: `npx wrangler secret put VISITS_KEY`. Wrangler asks for the value. Keep it out of the repository and out of chat.
2. Deploy both: `npm run deploy && npm run deploy:site`. The server makes its table the first time a line arrives. No schema step is needed.
3. Open `https://marks-gambit.<account>.workers.dev/?visits`, type the key and press Show who played. The page keeps the key on that device until you press Forget.
4. The log holds a random number each device makes for itself, the commander's first name, the battle and the level. No address. Lines older than 90 days are swept each night.
5. A player can turn it off under Settings: Share when the game is played.
6. To shut the log, delete the key: `npx wrangler secret delete VISITS_KEY`. The game still sends lines, and the server keeps them, but no one can read them until a key is set again.

## Turn it off

Set the site's build command back to `npm run build` and redeploy. The game then makes no request to the server. To stop the server too: `npx wrangler delete` in `server/`.

## Try it on this machine first

1. `cd server && printf 'TOKEN_SECRET=%s\n' "$(openssl rand -base64 48)" > .dev.vars`
2. `npm run schema:local && npm run dev`
3. In another terminal, from the repository root: `npx vite-node server/smoke.ts`
4. To see the panel: `VITE_ONLINE_API=http://localhost:8787 npm run dev` and open the play by post screen.

## Looking after it

- Remove a name from the board: `npx wrangler d1 execute marks-gambit --remote --command "DELETE FROM scores WHERE player_id IN (SELECT id FROM players WHERE name = 'Name'); DELETE FROM players WHERE name = 'Name';"`
- Read the last 50 audit lines: `npx wrangler d1 execute marks-gambit --remote --command "SELECT datetime(at/1000,'unixepoch') AS time, action, ok, detail FROM audit ORDER BY id DESC LIMIT 50;"`
- Change the secret: run step 5 again. Every token stops working and each player joins again. Their old scores stay under the old name.
- The sweep runs daily at 03:17 UTC. It deletes spent rate-limit rows and audit lines older than 90 days.
