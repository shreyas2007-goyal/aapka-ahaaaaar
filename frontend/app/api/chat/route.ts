import { jsonOk } from "@/lib/server/util";
import { AIExtractionEngine } from "@/lib/server/ai";
import {
  buildSystemPrompt,
  callExternalLlm,
  generateCleanNeuralFallback,
} from "@/lib/server/chat";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const text = String(body.message ?? "").trim();
  const lower = text.toLowerCase();
  let lang = AIExtractionEngine.detectLanguage(text);

  if (body.language === "hi") {
    lang = "Hindi";
  }

  const systemPrompt = await buildSystemPrompt();
  const provider = body.provider || "groq";
  const modelName = body.model_name || "llama-3.1-8b-instant";
  const apiKey: string | null = body.api_key ?? null;

  let externalReply: string | null = null;
  let externalErr: string | null = null;

  if (
    apiKey ||
    process.env.GROQ_API_KEY ||
    process.env.GEMINI_API_KEY ||
    provider === "ollama" ||
    ["llama", "apna-aahar", "qwen", "gemini", "gpt"].some((m) =>
      modelName.includes(m)
    )
  ) {
    [externalReply, externalErr] = await callExternalLlm(
      text,
      systemPrompt,
      apiKey,
      provider,
      modelName
    );
  }

  if (externalReply && externalReply.trim().length > 10) {
    let action: any = null;
    if (
      lower.includes("confirm") ||
      lower.includes("bacha") ||
      lower.includes("surplus") ||
      /\d+\s*(?:kg|meals|plates)/.test(lower)
    ) {
      let meals = 70;
      const mMatch = lower.match(/(\d+)\s*(?:meals|plates|लोग)/);
      const kgM = lower.match(/(\d+(?:\.\d+)?)\s*kg/);
      if (kgM) {
        meals = Math.max(1, Math.round((parseFloat(kgM[1]) * 1000) / 280));
      } else if (mMatch) {
        meals = parseInt(mMatch[1], 10);
      }

      action = {
        action_type: "CONFIRM_SURPLUS",
        label: `Confirm & Dispatch ${meals} Meals`,
        payload: {
          food_name: "Mixed Banquet Surplus",
          estimated_meals: meals,
          vegetarian: true,
          urgency: "HIGH",
          source_channel: "CHATBOT_10B_LLM",
          input_text: text,
        },
      };
    }

    const capProvider =
      provider.charAt(0).toUpperCase() + provider.slice(1);
    let modelLabel: string;
    if (provider === "ollama" || modelName.includes("apna-aahar")) {
      modelLabel = "Apna Aahar AI (Local Ollama Offline)";
    } else if (modelName.includes("gemini")) {
      modelLabel = "Gemini 1.5 Flash (Google Cloud AI)";
    } else if (modelName.includes("gemma")) {
      modelLabel = `Gemma 2 9B (${capProvider} Cloud)`;
    } else {
      modelLabel = `Llama 3.1 8B Instant (${capProvider} Cloud)`;
    }

    return jsonOk({
      reply: externalReply.trim(),
      intent: "LLM_ASSISTANT",
      detected_language: lang,
      action,
      structured_data: null,
      model_used: modelLabel,
    });
  }

  const fallbackRes = await generateCleanNeuralFallback(text, lower, lang);
  let finalReply: string = fallbackRes.reply;
  if (externalErr && apiKey) {
    finalReply = `[${externalErr}. Responding with live calibrated domain data:]\n\n${finalReply}`;
  }

  return jsonOk({
    reply: finalReply,
    intent: fallbackRes.intent ?? "GENERAL",
    detected_language: lang,
    action: fallbackRes.action ?? null,
    structured_data: fallbackRes.structured_data ?? null,
    model_used: fallbackRes.model ?? "Apna Aahar Calibrated 10B Engine",
  });
}
