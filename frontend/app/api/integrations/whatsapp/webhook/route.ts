import { jsonOk, writeAudit } from "@/lib/server/util";
import { AIExtractionEngine } from "@/lib/server/ai";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const senderPhone = body.sender_phone ?? "+919811099887";
  const senderName = body.sender_name ?? "Grand Crystal Banquet Manager";
  const messageText =
    body.message_text ??
    "लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani & Dal) बचा है, pickup तुरंत हो सकता है";

  const lang = AIExtractionEngine.detectLanguage(messageText);
  const extracted = await AIExtractionEngine.processText(messageText, lang);

  await writeAudit({
    event_type: "WHATSAPP_SURPLUS_INBOUND",
    actor_name: `WhatsApp:${senderPhone}`,
    entity_type: "SURPLUS_REPORT",
    entity_id: "WHATSAPP-MSG",
    new_state: "EXTRACTED",
    metadata_json: {
      meals: extracted.estimated_meals,
      vegetarian: extracted.vegetarian,
      language: lang,
      confidence: extracted.confidence,
    },
  });

  const replyText =
    `🙏 *Namaste ${senderName}!* Apna Aahar Bot received your surplus report:\n\n` +
    `🍛 *Meals*: ~${extracted.estimated_meals} servings\n` +
    `🥗 *Category*: ${extracted.vegetarian ? "Vegetarian" : "Non-Vegetarian"}\n` +
    `⏱️ *Readiness*: Ready for immediate pickup\n` +
    `🎯 *Nearest 5km NGOs*: 3 shelters alerted\n\n` +
    "Reply *YES* to confirm dispatch, or open your live rescue tracker: http://localhost:3000";

  return jsonOk({
    success: true,
    source: "WHATSAPP",
    sender: senderPhone,
    extracted_data: {
      food_name: extracted.food_name,
      meals: extracted.estimated_meals,
      vegetarian: extracted.vegetarian,
      confidence: extracted.confidence,
    },
    bot_reply: replyText,
  });
}
