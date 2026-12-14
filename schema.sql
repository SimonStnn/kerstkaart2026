CREATE TABLE berichten (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  naam        TEXT NOT NULL,
  bericht     TEXT,
  herinnering TEXT NOT NULL,
  aangemaakt  TEXT NOT NULL DEFAULT (datetime('now'))
);
