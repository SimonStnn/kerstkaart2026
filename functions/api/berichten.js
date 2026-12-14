// /api/berichten — berichtjes in D1 (binding: DB).
// Een liedje is een tekst als "C5:0,E5:320,G5:650": noot en starttijd in milliseconden.
const LIEDJE = /^[A-G][56]:\d{1,5}(,[A-G][56]:\d{1,5}){0,79}$/;

// POST: slaat een berichtje op, eventueel met een liedje.
export async function onRequestPost({ request, env }) {
  const { naam, bericht, herinnering, liedje, liedjeDelen } = await request.json();

  if (!naam?.trim() || !herinnering?.trim()) {
    return Response.json({ error: "Naam en favoriete herinnering zijn verplicht." }, { status: 400 });
  }
  if (liedje && !LIEDJE.test(liedje)) {
    return Response.json({ error: "Het liedje kon niet gelezen worden." }, { status: 400 });
  }

  await env.DB.prepare(
    "INSERT INTO berichten (naam, bericht, herinnering, liedje, liedje_delen) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(
      naam.trim().slice(0, 80),
      bericht?.trim().slice(0, 2000) || null,
      herinnering.trim().slice(0, 1000),
      liedje || null,
      liedje && liedjeDelen === true ? 1 : 0
    )
    .run();

  return Response.json({ ok: true });
}

// GET: de jukebox. Alleen naam en liedje van wie het delen aanvinkte; berichten en herinneringen blijven privé.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT id, naam, liedje FROM berichten WHERE liedje IS NOT NULL AND liedje_delen = 1 ORDER BY id DESC LIMIT 50"
  ).all();
  return Response.json({ liedjes: results });
}
