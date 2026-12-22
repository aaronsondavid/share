-- One row per time someone presses Send. Nothing is overwritten.
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  review TEXT NOT NULL,
  who TEXT NOT NULL,
  answers TEXT NOT NULL,
  feedback TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS submissions_created ON submissions (created_at);
