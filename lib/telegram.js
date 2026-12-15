// Hulpjes voor de Telegram-bot die liedjes voor de jukebox laat goedkeuren.
export const SITE = "https://kerstkaart2026.pages.dev";

const NAMEN = { C5: "do", D5: "re", E5: "mi", F5: "fa", G5: "sol", A5: "la", B5: "si", C6: "do²", D6: "re²", E6: "mi²" };

export async function telegram(env, methode, gegevens) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${methode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(gegevens),
  });
  const antwoord = await res.json().catch(() => ({}));
  // nooit de URL loggen: daar zit de token in
  if (!antwoord.ok) throw new Error(`Telegram ${methode}: ${antwoord.description || res.status}`);
  return antwoord.result;
}

// Een code die alleen wie de bot-token kent kan maken. Zo is er geen extra sleutel nodig.
export async function maakCode(env, doel) {
  const tekst = new TextEncoder();
  const sleutel = await crypto.subtle.importKey(
    "raw", tekst.encode(env.TELEGRAM_TOKEN), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", sleutel, tekst.encode(doel)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

export async function knoppen(env, id, stand) {
  const luister = { text: "🎵 Beluisteren", url: `${SITE}/#luister=${id}-${await maakCode(env, `luister:${id}`)}` };
  const goed = { text: "✅ Goedkeuren", callback_data: `goed:${id}` };
  const weiger = { text: stand === "goed" ? "❌ Toch weghalen" : "❌ Weigeren", callback_data: `weiger:${id}` };
  const keuze = stand === "goed" ? [weiger] : stand === "geweigerd" ? [{ ...goed, text: "✅ Toch goedkeuren" }] : [goed, weiger];
  return { inline_keyboard: [[luister], keuze] };
}

export async function vraagGoedkeuring(env, kaartje) {
  const { id, naam, bericht, herinnering, liedje } = kaartje;
  const noten = liedje.split(",").map((s) => NAMEN[s.split(":")[0]] || "?").join(" ");
  // zonder parse_mode: wat een bezoeker typt, blijft gewone tekst
  await telegram(env, "sendMessage", {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: [
      `🎄 Nieuw liedje voor de jukebox van ${naam}`,
      bericht && `Bericht:\n${bericht}`,
      `Favoriete herinnering:\n${herinnering}`,
      `Liedje:\n${noten}`,
    ].filter(Boolean).join("\n\n"),
    link_preview_options: { is_disabled: true },
    reply_markup: await knoppen(env, id),
  });
}
