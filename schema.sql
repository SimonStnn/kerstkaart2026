CREATE TABLE berichten (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  naam         TEXT NOT NULL,
  bericht      TEXT,
  herinnering  TEXT NOT NULL,
  liedje       TEXT,                        -- bv. "C5:0,E5:320,G5:650"
  liedje_delen INTEGER NOT NULL DEFAULT 0,  -- 0 = niet in de jukebox, 1 = goedgekeurd, 2 = wacht op goedkeuring
  aangemaakt   TEXT NOT NULL DEFAULT (datetime('now'))
);
