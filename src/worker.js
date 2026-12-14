// Cloudflare Worker: serveert de statische kaart (public/) en de API voor berichten.
//
//   POST   /api/berichten        -> nieuw bericht opslaan (publiek)
//   GET    /api/berichten        -> alle berichten (Authorization: Bearer <ADMIN_TOKEN>)
//   DELETE /api/berichten/:id    -> bericht verwijderen (Authorization: Bearer <ADMIN_TOKEN>)

const LIMIETEN = { naam: 80, bericht: 2000, herinnering: 1000 };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/berichten") {
      if (request.method === "POST") return nieuwBericht(request, env);
      if (request.method === "GET") return lijst(request, env);
      return json({ error: "Methode niet toegestaan." }, 405, { Allow: "GET, POST" });
    }

    const verwijder = url.pathname.match(/^\/api\/berichten\/(\d+)$/);
    if (verwijder && request.method === "DELETE") return verwijderBericht(request, env, Number(verwijder[1]));

    if (url.pathname.startsWith("/api/")) return json({ error: "Niet gevonden." }, 404);

    return env.ASSETS.fetch(request);
  },
};

async function nieuwBericht(request, env) {
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    return json({ error: "Verwacht JSON." }, 415);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ error: "Ongeldige gegevens." }, 400);
  }

  // Honeypot: bots vullen dit verborgen veld in. Doe alsof het gelukt is.
  if (data.website) return json({ ok: true }, 201);

  const naam = schoon(data.naam);
  const bericht = schoon(data.bericht);
  const herinnering = schoon(data.herinnering);

  if (!naam || !herinnering) return json({ error: "Naam en favoriete herinnering zijn verplicht." }, 400);
  if (naam.length > LIMIETEN.naam || bericht.length > LIMIETEN.bericht || herinnering.length > LIMIETEN.herinnering) {
    return json({ error: "Je bericht is te lang." }, 400);
  }

  await env.DB.prepare("INSERT INTO berichten (naam, bericht, herinnering) VALUES (?, ?, ?)")
    .bind(naam, bericht || null, herinnering)
    .run();

  return json({ ok: true }, 201);
}

async function lijst(request, env) {
  const fout = controleerAdmin(request, env);
  if (fout) return fout;

  const { results } = await env.DB.prepare(
    "SELECT id, naam, bericht, herinnering, aangemaakt FROM berichten ORDER BY aangemaakt DESC"
  ).all();
  return json({ berichten: results });
}

async function verwijderBericht(request, env, id) {
  const fout = controleerAdmin(request, env);
  if (fout) return fout;

  await env.DB.prepare("DELETE FROM berichten WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

function controleerAdmin(request, env) {
  if (!env.ADMIN_TOKEN) return json({ error: "ADMIN_TOKEN is niet ingesteld." }, 503);
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!gelijk(token, env.ADMIN_TOKEN)) return json({ error: "Geen toegang." }, 401);
  return null;
}

// Vergelijking in constante tijd, zodat het token niet via timing te raden is.
function gelijk(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let verschil = x.length ^ y.length;
  for (let i = 0; i < y.length; i++) verschil |= (x[i] ?? 0) ^ y[i];
  return verschil === 0;
}

function schoon(waarde) {
  return typeof waarde === "string" ? waarde.trim() : "";
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
