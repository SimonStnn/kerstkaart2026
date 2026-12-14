CREATE TABLE berichten (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  naam         TEXT NOT NULL,
  bericht      TEXT,
  herinnering  TEXT NOT NULL,
  liedje       TEXT,                        -- bv. "C5:0,E5:320,G5:650"
  liedje_delen INTEGER NOT NULL DEFAULT 0,  -- 1 = mag in de jukebox (met naam)
  aangemaakt   TEXT NOT NULL DEFAULT (datetime('now'))
);
