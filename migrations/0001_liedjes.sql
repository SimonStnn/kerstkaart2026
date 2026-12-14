-- Eenmalig uitvoeren op een bestaande database (D1-console), vóór je de nieuwe versie deployt.
ALTER TABLE berichten ADD COLUMN liedje TEXT;
ALTER TABLE berichten ADD COLUMN liedje_delen INTEGER NOT NULL DEFAULT 0;
