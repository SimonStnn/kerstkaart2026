# Kerstkaart 2026

Digitale kerstkaart op **kerstkaart.stijnen.be**, gehost op Cloudflare Pages (gratis).

```
public/                    de site (index.html, style.css, app.js)
functions/api/berichten.js POST /api/berichten -> bewaart een bericht (en eventueel een liedje) in D1
                           GET  /api/berichten -> de jukebox: naam + liedje, alleen als de afzender delen aanvinkte
schema.sql                 tabel voor de berichten (nieuwe database)
migrations/                aanpassingen voor een bestaande database
```

## Setup op Cloudflare (eenmalig)

1. **D1-database** – *Storage & databases → D1 SQLite Database → Create Database*, naam `kerstkaart2026`,
   *Specify jurisdiction → The European Union* (de berichten zijn persoonsgegevens).
   Open de database → *Console*, plak de inhoud van `schema.sql` en voer uit.
2. **Pages-project** – *Workers & Pages → Create application → Continue to Pages → Import an existing Git repository*
   → `SimonStnn/kerstkaart2026`. (Het standaardscherm maakt een Worker; dit project is Pages.)
   - Framework preset: *None*
   - Build command: *(leeg)*
   - Build output directory: `public`
3. **D1 koppelen** – Pages-project → *Settings → Bindings → Add → D1 database*:
   variabele `DB`, database `kerstkaart2026`. Daarna opnieuw deployen (*Deployments → Retry deployment*).

Elke push naar `main` deployt automatisch.

## Bestaande database bijwerken (liedjes)

Bestond de D1-database al vóór de liedjes-functie? Voer dan **vóór** het deployen eenmalig
`migrations/0001_liedjes.sql` uit in de D1-console. Zonder die kolommen mislukt het versturen van kaartjes.

## Domein (DNS bij OVH)

1. Pages-project → *Custom domains → Set up a custom domain* → `kerstkaart.stijnen.be`.
2. In OVH (*Web Cloud → Domeinnamen → stijnen.be → DNS-zone → Record toevoegen*):
   type **CNAME**, subdomein `kerstkaart`, doel `kerstkaart2026.pages.dev.`
   (gebruik de `*.pages.dev`-naam die Cloudflare toont).
3. Wacht tot Cloudflare het domein op *Active* zet (meestal enkele minuten).

Doe stap 1 vóór stap 2, anders geeft Cloudflare een foutpagina.

## Berichten lezen

D1-database `kerstkaart2026` → *Console*:

```sql
SELECT * FROM berichten ORDER BY aangemaakt DESC;
```

Een liedje uit de jukebox halen (bv. op vraag van de afzender):

```sql
UPDATE berichten SET liedje_delen = 0 WHERE id = 123;
```
