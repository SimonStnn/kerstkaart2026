-- Tabel voor de berichtjes die bezoekers terugsturen.
CREATE TABLE IF NOT EXISTS berichten (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  naam        TEXT NOT NULL,
  bericht     TEXT,
  herinnering TEXT NOT NULL,
  aangemaakt  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_berichten_aangemaakt ON berichten (aangemaakt);
