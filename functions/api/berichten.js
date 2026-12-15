// /api/berichten — berichtjes in D1 (binding: DB).
import { maakCode, vraagGoedkeuring } from "../../lib/telegram.js";

// Een liedje is een tekst als "C5:0,E5:320,G5:650": noot en starttijd in milliseconden.
const LIEDJE = /^[A-G][56]:\d{1,5}(,[A-G][56]:\d{1,5}){0,79}$/;
const MAX_GROOTTE = 20000; // tekens; een vol kaartje haalt dit nooit

// liedje_delen: 0 = niet in de jukebox, 1 = goedgekeurd, 2 = wacht op goedkeuring
const NIET = 0, GOEDGEKEURD = 1, WACHT = 2;

const fout = (error, status = 400) => Response.json({ error }, { status });
const schoon = (waarde, max) => (typeof waarde === "string" ? waarde.trim().slice(0, max) : "");

// POST: slaat een berichtje op, eventueel met een liedje.
export async function onRequestPost({ request, env, waitUntil }) {
  let invoer;
  try {
    const tekst = await request.text();
    if (tekst.length > MAX_GROOTTE) return fout("Je kaartje is te lang.", 413);
    invoer = JSON.parse(tekst) ?? {};
  } catch {
    return fout("Het kaartje kon niet gelezen worden.");
  }

  const kaartje = {
    naam: schoon(invoer.naam, 80),
    bericht: schoon(invoer.bericht, 2000) || null,
    herinnering: schoon(invoer.herinnering, 1000),
    liedje: invoer.liedje || null,
  };
  if (!kaartje.naam || !kaartje.herinnering) return fout("Naam en favoriete herinnering zijn verplicht.");
  if (kaartje.liedje && (typeof kaartje.liedje !== "string" || !LIEDJE.test(kaartje.liedje))) {
    return fout("Het liedje kon niet gelezen worden.");
  }
  if (botcontroleAan(env) && !(await isMens(env, invoer.botcontrole))) {
    return fout("De controle tegen bots is niet gelukt.", 403);
  }

  const delen = kaartje.liedje && invoer.liedjeDelen === true;
  const { meta } = await env.DB.prepare(
    "INSERT INTO berichten (naam, bericht, herinnering, liedje, liedje_delen) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(kaartje.naam, kaartje.bericht, kaartje.herinnering, kaartje.liedje, delen ? WACHT : NIET)
    .run();

  // Het kaartje is bewaard. Lukt Telegram niet, dan blijft het liedje gewoon wachten in de database.
  if (delen && env.TELEGRAM_TOKEN && env.TELEGRAM_CHAT_ID) {
    waitUntil(vraagGoedkeuring(env, { ...kaartje, id: meta.last_row_id }).catch((e) => console.error(e.message)));
  }
  return Response.json({ ok: true });
}

// GET: de jukebox. Alleen naam en liedje van goedgekeurde liedjes; berichten en herinneringen blijven privé.
// Met ?luister=<id>&code=<code> (de link in Telegram) komt één liedje terug dat nog op goedkeuring wacht.
export async function onRequestGet({ request, env }) {
  const { searchParams } = new URL(request.url);
  if (searchParams.has("luister")) {
    const id = searchParams.get("luister");
    if (!env.TELEGRAM_TOKEN || searchParams.get("code") !== (await maakCode(env, `luister:${id}`))) {
      return fout("Deze link klopt niet.", 403);
    }
    const liedje = await env.DB.prepare("SELECT naam, liedje FROM berichten WHERE id = ? AND liedje IS NOT NULL")
      .bind(Number(id))
      .first();
    return liedje ? Response.json(liedje) : fout("Dit liedje bestaat niet meer.", 404);
  }

  const { results } = await env.DB.prepare(
    "SELECT id, naam, liedje FROM berichten WHERE liedje IS NOT NULL AND liedje_delen = ? ORDER BY id DESC LIMIT 50"
  ).bind(GOEDGEKEURD).all();
  return Response.json({ liedjes: results, botcontrole: botcontroleAan(env) ? env.TURNSTILE_SITEKEY : null });
}

// ---------- Botcontrole (Cloudflare Turnstile) ----------
// Staat pas aan als beide sleutels in Cloudflare ingevuld zijn.
const botcontroleAan = (env) => Boolean(env.TURNSTILE_SITEKEY && env.TURNSTILE_SECRET);

async function isMens(env, antwoord) {
  if (typeof antwoord !== "string" || !antwoord) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: antwoord }),
    });
    return (await res.json()).success === true;
  } catch {
    return false;
  }
}
