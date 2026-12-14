-- Mark's Gambit, Stage 3. Run once against the D1 database. See docs/runbooks/stage3.md.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created INTEGER NOT NULL
);

-- One row for each player's best on one battle. A weekly dispatch has its own row for each week.
CREATE TABLE IF NOT EXISTS scores (
  player_id TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  week TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL,
  commander TEXT NOT NULL,
  class_name TEXT NOT NULL,
  specialisation TEXT NOT NULL,
  level INTEGER NOT NULL,
  simulated INTEGER NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY (player_id, mission_id, difficulty, week)
);
CREATE INDEX IF NOT EXISTS scores_board ON scores (mission_id, difficulty, week, total DESC, created);

-- Every code ever accepted, by hash. A code is taken once.
CREATE TABLE IF NOT EXISTS codes (
  hash TEXT PRIMARY KEY,
  created INTEGER NOT NULL
);

-- Request counts for the rate limits. Old windows are swept daily.
CREATE TABLE IF NOT EXISTS hits (
  bucket TEXT NOT NULL,
  key TEXT NOT NULL,
  window INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (bucket, key, window)
);

-- The audit log. It holds no address, token or code. Rows older than 90 days are swept daily.
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  ok INTEGER NOT NULL,
  player_id TEXT NOT NULL,
  addr TEXT NOT NULL,
  detail TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_at ON audit (at);

-- The visit log: the game was opened, or a battle began or ended, on one device. A random device number, the
-- commander's first name and the battle. No address, account or code. Rows older than 90 days are swept daily.
-- The server also makes this table on first use.
CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, device TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, mission TEXT NOT NULL, mode TEXT NOT NULL, level INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS visits_at ON visits (at);
