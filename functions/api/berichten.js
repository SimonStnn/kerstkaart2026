// POST /api/berichten — slaat een berichtje op in D1 (binding: DB).
export async function onRequestPost({ request, env }) {
  const { naam, bericht, herinnering } = await request.json();

  if (!naam?.trim() || !herinnering?.trim()) {
    return Response.json({ error: "Naam en favoriete herinnering zijn verplicht." }, { status: 400 });
  }

  await env.DB.prepare("INSERT INTO berichten (naam, bericht, herinnering) VALUES (?, ?, ?)")
    .bind(naam.trim().slice(0, 80), bericht?.trim().slice(0, 2000) || null, herinnering.trim().slice(0, 1000))
    .run();

  return Response.json({ ok: true });
}
