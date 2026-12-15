// /foto/:naam — de gezichten op de kaart, uit public/foto/.
// Enkel de kaart zelf mag ze laden: niet via een rechtstreekse link, en niet vanuit een andere website.
export async function onRequestGet({ request, env, params }) {
  if (!vanDeKaart(request)) return new Response("Geen toegang.", { status: 403 });
  if (!/^[a-z0-9-]+\.webp$/.test(params.naam)) return new Response("Niet gevonden.", { status: 404 });

  const foto = await env.ASSETS.fetch(new URL(request.url));
  // voor een bestand dat niet bestaat, geeft Pages de startpagina terug
  if (!foto.ok || !foto.headers.get("Content-Type")?.startsWith("image/")) {
    return new Response("Niet gevonden.", { status: 404 });
  }
  return new Response(foto.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=86400",
      "Vary": "Sec-Fetch-Site, Sec-Fetch-Dest",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, noimageindex",
    },
  });
}

function vanDeKaart(request) {
  const site = request.headers.get("Sec-Fetch-Site");
  if (site) return site === "same-origin" && request.headers.get("Sec-Fetch-Dest") === "image";
  // oudere browsers sturen Sec-Fetch niet mee
  try {
    return new URL(request.headers.get("Referer")).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
