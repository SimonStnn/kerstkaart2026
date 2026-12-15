// /api/telegram — de bot waarmee liedjes voor de jukebox goedgekeurd worden.
import { SITE, telegram, maakCode, knoppen } from "../../lib/telegram.js";

// GET: één keer openen na het instellen; vertelt Telegram waar de tikken op de knoppen naartoe moeten.
export async function onRequestGet({ env }) {
  if (!env.TELEGRAM_TOKEN) return tekst("TELEGRAM_TOKEN is nog niet ingesteld in Cloudflare.", 503);
  try {
    await telegram(env, "setWebhook", {
      url: `${SITE}/api/telegram`,
      secret_token: await maakCode(env, "webhook"),
      allowed_updates: ["message", "callback_query"],
    });
  } catch (fout) {
    console.error(fout.message);
    return tekst("Telegram aanvaardt de token niet. Kijk TELEGRAM_TOKEN na in Cloudflare.", 502);
  }
  return tekst(env.TELEGRAM_CHAT_ID
    ? "De bot is gekoppeld. Nieuwe liedjes komen in je Telegram."
    : "De bot is gekoppeld. Stuur nu /start naar je bot: je krijgt je chat-ID terug.");
}

// POST: een bericht of een tik op een knop, verstuurd door Telegram.
export async function onRequestPost({ request, env }) {
  if (!env.TELEGRAM_TOKEN) return tekst("Niet ingesteld.", 503);
  // enkel Telegram kent deze code
  if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== (await maakCode(env, "webhook"))) {
    return tekst("Geen toegang.", 403);
  }
  const { message, callback_query: tik } = await request.json();

  if (message?.text?.startsWith("/start") && message.chat.type === "private") {
    await telegram(env, "sendMessage", {
      chat_id: message.chat.id,
      text: String(message.chat.id) === env.TELEGRAM_CHAT_ID
        ? "Alles staat klaar. Nieuwe liedjes voor de jukebox komen hier binnen."
        : `Je chat-ID is ${message.chat.id}. Zet dit getal in Cloudflare als TELEGRAM_CHAT_ID.`,
    });
  }

  if (tik) await verwerkTik(env, tik);
  return tekst("ok");
}

async function verwerkTik(env, tik) {
  const [, keuze, id] = /^(goed|weiger):(\d{1,9})$/.exec(tik.data || "") || [];
  // enkel de eigenaar beslist, ook als iemand anders de knop te zien krijgt
  if (!keuze || String(tik.from.id) !== env.TELEGRAM_CHAT_ID) {
    return telegram(env, "answerCallbackQuery", { callback_query_id: tik.id, text: "Dat mag alleen de eigenaar." });
  }
  const goed = keuze === "goed";
  const { meta } = await env.DB.prepare("UPDATE berichten SET liedje_delen = ? WHERE id = ? AND liedje IS NOT NULL")
    .bind(goed ? 1 : 0, Number(id))
    .run();
  await telegram(env, "answerCallbackQuery", {
    callback_query_id: tik.id,
    text: !meta.changes ? "Dit liedje bestaat niet meer." : goed ? "Het liedje staat in de jukebox." : "Het liedje staat niet in de jukebox.",
  });
  if (!meta.changes) return;
  await telegram(env, "editMessageReplyMarkup", {
    chat_id: tik.message.chat.id,
    message_id: tik.message.message_id,
    reply_markup: await knoppen(env, id, goed ? "goed" : "geweigerd"),
  }).catch((fout) => console.error(fout.message)); // twee keer dezelfde tik geeft "not modified"
}

const tekst = (inhoud, status = 200) =>
  new Response(inhoud, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
