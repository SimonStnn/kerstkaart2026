# Kerstkaart 2026

Digitale kerstkaart op **kerstkaart.stijnen.be**, gehost op Cloudflare Pages (gratis).

```
public/                    de site (index.html, style.css, app.js)
functions/api/berichten.js POST /api/berichten -> bewaart een bericht in D1
schema.sql                 tabel voor de berichten
```

## Setup op Cloudflare (eenmalig)

1. **D1-database** – *Storage & Databases → D1 → Create*, naam `kerstkaart`.
   Open de database → *Console*, plak de inhoud van `schema.sql` en voer uit.
2. **Pages-project** – *Workers & Pages → Create → Pages → Connect to Git* → `SimonStnn/kerstkaart2026`.
   - Framework preset: *None*
   - Build command: *(leeg)*
   - Build output directory: `public`
3. **D1 koppelen** – Pages-project → *Settings → Bindings → Add → D1 database*:
   variabele `DB`, database `kerstkaart`. Daarna opnieuw deployen (*Deployments → Retry deployment*).

Elke push naar `main` deployt automatisch.

## Domein (DNS bij OVH)

1. Pages-project → *Custom domains → Set up a custom domain* → `kerstkaart.stijnen.be`.
2. In OVH (*Web Cloud → Domeinnamen → stijnen.be → DNS-zone → Record toevoegen*):
   type **CNAME**, subdomein `kerstkaart`, doel `kerstkaart2026.pages.dev.`
   (gebruik de `*.pages.dev`-naam die Cloudflare toont).
3. Wacht tot Cloudflare het domein op *Active* zet (meestal enkele minuten).

Doe stap 1 vóór stap 2, anders geeft Cloudflare een foutpagina.

## Berichten lezen

D1-database `kerstkaart` → *Console*:

```sql
SELECT * FROM berichten ORDER BY aangemaakt DESC;
```
