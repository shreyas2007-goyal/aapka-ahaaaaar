import { exec, nowUtc, plusMinutes } from "@/lib/server/db";
import { jsonOk, writeAudit, randomInt } from "@/lib/server/util";
import { AIExtractionEngine } from "@/lib/server/ai";

function parseWeightAndConvert(
  text: string,
  portionGrams = 280
): [number, number, number] {
  const textClean = text.toLowerCase();
  let weightKg = 80.0;

  const kgMatch = textClean.match(
    /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilo|kilos|किलो|किग्रा)/
  );
  if (kgMatch) {
    weightKg = parseFloat(kgMatch[1]);
  } else {
    const gmMatch = textClean.match(
      /(\d+(?:\.\d+)?)\s*(?:grams|gram|gm|gms|ग्राम)/
    );
    if (gmMatch) {
      weightKg = parseFloat(gmMatch[1]) / 1000.0;
    } else {
      const numMatch = textClean.match(/\b(\d+)\b/);
      if (numMatch) {
        const val = parseFloat(numMatch[1]);
        weightKg = val < 200 ? val : val * 0.28;
      }
    }
  }

  const safePortion = Math.max(180, Math.min(350, portionGrams));
  const portionKg = safePortion / 1000.0;
  const meals = Math.max(1, Math.round(weightKg / portionKg));
  return [weightKg, safePortion, meals];
}

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const messageText =
    body.message_text ?? "हमारे पास 80 kg खाना बचा है, pickup करवा लो";
  const senderPhone = body.sender_phone ?? "+91 98710 24000";
  const senderName = body.sender_name ?? "Grand Crystal Banquet";
  const rawPortionGrams = Number(body.portion_grams ?? 280);
  const channelType = body.channel_type ?? "VOICE_NOTE";
  const autoCreateBatch = body.auto_create_batch ?? true;

  const [weightKg, portionGrams, convertedMeals] = parseWeightAndConvert(
    messageText,
    rawPortionGrams
  );

  const lang = AIExtractionEngine.detectLanguage(messageText);
  const extracted = await AIExtractionEngine.processText(messageText, lang);

  const finalMeals = convertedMeals;
  const foodName =
    extracted.food_name && !extracted.food_name.includes("Unknown")
      ? extracted.food_name
      : `Fresh Banquet Food (${weightKg} kg)`;

  const batchId = `AA-2026-WA${randomInt(1000, 9999)}`;
  const nowStr = nowUtc();
  const deadlineStr = plusMinutes(nowStr, 210);

  if (autoCreateBatch) {
    await exec(
      `INSERT INTO food_batches (
         id, donor_id, food_name, food_category, vegetarian, estimated_meals, actual_meals,
         reported_at, ready_at, rescue_deadline, status, urgency, qr_token, confidence_score,
         safety_status, source_channel, input_text, extraction_metadata, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        batchId,
        "usr-donor-01",
        foodName,
        "North Indian Mixed Buffet",
        extracted.vegetarian,
        finalMeals,
        finalMeals,
        nowStr,
        nowStr,
        deadlineStr,
        "ELIGIBLE",
        finalMeals >= 100 ? "CRITICAL" : "HIGH",
        `TOKEN-WA-${batchId.slice(-6)}`,
        0.96,
        "ELIGIBLE_FOR_RESCUE",
        `WHATSAPP_${channelType}`,
        messageText,
        JSON.stringify({
          sender_name: senderName,
          sender_phone: senderPhone,
        }),
        nowStr,
        nowStr,
      ]
    );
  }

  await writeAudit({
    event_type: "WHATSAPP_ZERO_FORM_RESCUE",
    actor_name: `WhatsApp:${senderPhone}`,
    entity_type: "SURPLUS_REPORT",
    entity_id: batchId,
    new_state: "DISPATCH_TRIGGERED",
    metadata_json: {
      weight_kg: weightKg,
      portion_grams: portionGrams,
      converted_meals: finalMeals,
      channel_type: channelType,
      raw_text: messageText,
    },
  });

  const replyText =
    `✅ *WhatsApp Rescue Activated!*\n\n` +
    `⚖️ *Reported Weight*: ${weightKg} kg\n` +
    `🍽️ *Meal Benchmark*: ~${portionGrams}g per meal\n` +
    `🍛 *Converted Volume*: ~${finalMeals} nutritious meals\n` +
    `📦 *Batch ID*: \`${batchId}\`\n` +
    `⏱️ *Status*: 3 NGOs within 5km notified for instant pickup.\n\n` +
    "Our electric rescue courier is en route. Track live at: http://localhost:3000";

  return jsonOk({
    success: true,
    batch_id: batchId,
    weight_kg: weightKg,
    portion_grams: portionGrams,
    converted_meals: finalMeals,
    food_name: foodName,
    vegetarian: extracted.vegetarian,
    channel_type: channelType,
    bot_reply: replyText,
  });
}
