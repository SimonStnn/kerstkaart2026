# Kerstkaart 2026

Digitale kerstkaart op **kerstkaart.stijnen.be**: een cadeautje dat opengaat, een kaart met wensen,
en een formulier waarmee bezoekers een berichtje terugsturen.

Volledig gratis te hosten op Cloudflare:

| Onderdeel            | Cloudflare-product                | Gratis limiet (ruim voldoende) |
|----------------------|-----------------------------------|--------------------------------|
| Website (HTML/CSS/JS)| Workers Static Assets             | onbeperkt statische requests   |
| `/api/berichten`     | Worker (`src/worker.js`)          | 100.000 requests/dag           |
| Opslag berichten     | D1 (SQLite)                       | 5 GB, 100.000 writes/dag       |

## Structuur

```
public/            statische site (index.html, style.css, app.js, berichten.html)
src/worker.js      API: berichten opslaan, oplijsten en verwijderen
migrations/        SQL voor de D1-database
wrangler.jsonc     Cloudflare-configuratie
```

## Eenmalige setup op Cloudflare

1. **D1-database aanmaken** – Dashboard → *Storage & Databases* → *D1 SQL Database* → *Create*,
   naam `kerstkaart`. Kopieer de *Database ID* en zet die in `wrangler.jsonc` (`database_id`). Commit + push.
2. **Worker koppelen aan GitHub** – Dashboard → *Workers & Pages* → *Create* → *Import a repository* →
   kies `SimonStnn/kerstkaart2026`.
   - Build command: *(leeg laten)*
   - Deploy command: `npm run deploy`  (past eerst de migraties toe, dan `wrangler deploy`)
3. **Admin-token instellen** – Worker → *Settings* → *Variables and Secrets* → *Add* → type **Secret**,
   naam `ADMIN_TOKEN`, waarde: een lang willekeurig wachtwoord.
4. **Eigen domein** – zie hieronder.

Elke push naar `main` deployt daarna automatisch.

## Domein kerstkaart.stijnen.be

- **stijnen.be staat al op Cloudflare (nameservers bij Cloudflare):** Worker → *Settings* →
  *Domains & Routes* → *Add* → *Custom domain* → `kerstkaart.stijnen.be`. Cloudflare maakt het DNS-record
  en het SSL-certificaat zelf aan; een handmatige CNAME is dan niet nodig.
- **stijnen.be staat bij een andere DNS-provider:** een Worker heeft geen vast `*.workers.dev`-adres dat je
  zomaar als CNAME kunt gebruiken met een eigen domein (Cloudflare levert dan geen certificaat voor
  `kerstkaart.stijnen.be`). Opties: de zone naar Cloudflare verhuizen (gratis plan), of de site via
  Cloudflare **Pages** draaien, waar een CNAME naar `<project>.pages.dev` wél ondersteund wordt.

## Berichten lezen

Ga naar `/berichten.html` en geef het `ADMIN_TOKEN` in. Daar kan je berichten ook verwijderen.

## Lokaal ontwikkelen (optioneel, vereist Node.js)

```bash
npm install
echo ADMIN_TOKEN=test > .dev.vars
npm run dev        # http://localhost:8787
```

## Aanpassen

- Tekst en ondertekening: `public/index.html`
- Eigen foto i.p.v. de kerstboom: zet `public/foto.jpg` en vervang de `<svg>` in `<figure class="foto">`
  door `<img src="/foto.jpg" alt="…">`.
- Kleuren: CSS-variabelen bovenaan `public/style.css`.
