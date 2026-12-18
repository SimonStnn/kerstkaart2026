# 🎄 Kerstkaart 2026

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fkerstkaart2026.pages.dev&label=kerstkaart2026.pages.dev&up_message=online&down_message=offline)](https://kerstkaart2026.pages.dev)
[![Cloudflare Pages](https://img.shields.io/badge/gehost%20op-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com)
[![Cloudflare D1](https://img.shields.io/badge/database-Cloudflare%20D1%20(EU)-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Laatste commit](https://img.shields.io/github/last-commit/SimonStnn/kerstkaart2026?label=laatste%20commit)](https://github.com/SimonStnn/kerstkaart2026/commits/main)

Een digitale, speelse kerstkaart voor familie en vrienden. Bezoekers vegen een aangedampt raam schoon,
plukken wensen uit de kerstboom, spelen er een liedje op en sturen een kaartje terug.

**Live:** https://kerstkaart2026.pages.dev

## Wat kun je ermee?

- **Het raam schoonvegen.** De kaart zit achter een beslagen raam; vegen met vinger of muis maakt het schoon (met veeggeluid).
  Wie niet kan vegen, klikt op *open het raam*.
- **Wensen plukken.** Elke kerstbal klinkt en toont een wens. Wie alle zeven vindt, ziet de ster branden.
- **Een liedje spelen.** Met *Maak een liedje* kies je per bal een noot (do tot hoge mi), neem je je liedje op en stuur je het mee.
- **Een kaartje terugsturen.** Naam, bericht (optioneel) en favoriete herinnering, met een poststempel als bevestiging.
- **De jukebox.** Liedjes die anderen deelden, plus drie bekende kerstliedjes om mee te beginnen.

## Waar draait het?

| | |
|---|---|
| **Site** | https://kerstkaart2026.pages.dev |
| **Hosting** | Cloudflare Pages, project `kerstkaart2026` |
| **Database** | Cloudflare D1, database `kerstkaart2026` (jurisdictie: EU), binding `DB` |
| **Deploy** | automatisch bij elke push naar `main` |

**Een deploy opvolgen**

- **Op GitHub:** het vinkje naast een commit toont de check *Cloudflare Pages*; via *Details* kom je bij die deploy.
  GitHub toont geen blok "Deployments": Cloudflare Pages meldt deploys als check, niet als GitHub-deployment.
- **In Cloudflare:** *Workers & Pages → kerstkaart2026 → Deployments* toont alle deploys met hun logs.
  Een mislukte of oude deploy opnieuw starten: *⋯ → Retry deployment*.

## Projectstructuur

```
public/                      de site: index.html, style.css, app.js (en _headers: beveiliging, geen zoekmachines)
public/gezin.js              het gezin rond de boom: zes figuren in kersttruien, elk met een actie bij een tik
public/foto/                 de zes gezichten (persoon-1 t/m 6), zonder extra gegevens zoals locatie
functions/api/berichten.js   POST /api/berichten  bewaart een kaartje (en eventueel een liedje)
                             GET  /api/berichten  de jukebox: alleen naam + liedje, alleen na goedkeuring
functions/api/telegram.js    de bot: knoppen om een liedje goed te keuren of te weigeren
functions/foto/[naam].js     de gezichten enkel voor de kaart zelf
lib/telegram.js              gedeelde hulpjes voor de bot
schema.sql                   de tabel, voor een nieuwe database
migrations/0001_liedjes.sql  voegt de liedjeskolommen toe aan een oudere database
seed/kerstliedjes.sql        drie voorbeeldliedjes voor de jukebox
```

Een liedje wordt bewaard als tekst, bijvoorbeeld `E5:0,E5:280,E5:560`: telkens een noot en de starttijd in milliseconden.
De backend aanvaardt alleen dat formaat (maximaal 80 noten).

## Privacy

- Berichten en herinneringen zijn **privé**: alleen leesbaar in de D1-console.
- Een liedje komt alleen in de **openbare jukebox** als de afzender dat zelf aanvinkt (standaard uit) **en** wij het goedkeuren. De jukebox toont dan enkel naam en liedje.
- Wie "delen" aanvinkt, stuurt het **hele kaartje** naar onze Telegram. Dat staat bij het vinkje. Andere kaartjes gaan nooit naar Telegram.
- De **foto's** staan met toestemming van iedereen erop in deze repo. Op de site kan enkel de kaart ze laden. Wie de kaart bekijkt, kan er wel altijd een schermafdruk van maken; wie toegang heeft tot de repo, kan ze downloaden.
- Zoekmachines krijgen de vraag de site **niet** op te nemen.
- De database staat in de **EU-jurisdictie**.

## Opnieuw opzetten op Cloudflare

1. **D1-database:** *Storage & databases → D1 SQLite Database → Create Database*, naam `kerstkaart2026`,
   *Specify jurisdiction → The European Union*. Open de database → *Console* en voer `schema.sql` uit.
2. **Pages-project:** *Workers & Pages → Create application → Continue to Pages → Import an existing Git repository*
   → `SimonStnn/kerstkaart2026`. Framework preset *None*, build command leeg, build output directory `public`.
   Het standaardscherm maakt een Worker; dit project is Pages, vandaar *Continue to Pages*.
3. **Database koppelen:** Pages-project → *Settings → Bindings → Add → D1 database*: variabele `DB`, database `kerstkaart2026`.
   Een binding werkt pas na de volgende deploy.
4. **Voorbeeldliedjes (optioneel):** voer `seed/kerstliedjes.sql` uit in de D1-console.

5. **Foto's:** de zes gezichten staan in `public/foto/` en gaan mee met elke deploy. Ontbreekt er een, dan toont de kaart
   niemand rond de boom.
6. **Goedkeuring via Telegram:** Pages-project → *Settings → Variables and Secrets → Add*.
   1. Voeg `TELEGRAM_TOKEN` toe (de token van @BotFather, versleuteld) en deploy opnieuw.
   2. Open één keer https://kerstkaart2026.pages.dev/api/telegram en stuur daarna `/start` naar de bot.
   3. De bot antwoordt met je chat-ID. Voeg die toe als `TELEGRAM_CHAT_ID` en deploy opnieuw.
7. **Botcontrole (optioneel):** maak een widget op https://dash.cloudflare.com/?to=/:account/turnstile voor de hostnamen van de site.
   Voeg `TURNSTILE_SITEKEY` en `TURNSTILE_SECRET` (versleuteld) toe en deploy opnieuw. De controle start pas als beide er staan.

Bestond de database al vóór de liedjesfunctie? Voer dan eerst `migrations/0001_liedjes.sql` uit, vóór je deployt.

## Eigen domein (optioneel, DNS bij OVH)

1. Pages-project → *Custom domains → Set up a custom domain* → `kerstkaart.stijnen.be`.
2. In OVH (*Web Cloud → Domeinnamen → stijnen.be → DNS-zone → Record toevoegen*):
   type **CNAME**, subdomein `kerstkaart`, doel `kerstkaart2026.pages.dev.`
3. Wacht tot Cloudflare het domein op *Active* zet.

Doe stap 1 vóór stap 2, anders geeft Cloudflare een foutpagina.

## Beheer in de D1-console

```sql
-- alle kaartjes, nieuwste eerst
SELECT * FROM berichten ORDER BY aangemaakt DESC;

-- liedjes die nog op goedkeuring wachten (0 = niet delen of geweigerd, 1 = in de jukebox, 2 = wacht)
SELECT id, naam, liedje FROM berichten WHERE liedje_delen = 2;

-- een liedje uit de jukebox halen (bv. op vraag van de afzender)
UPDATE berichten SET liedje_delen = 0 WHERE id = 123;

-- de voorbeeldliedjes weer weghalen
DELETE FROM berichten WHERE herinnering = 'Voorbeeldliedje voor de jukebox';
```
