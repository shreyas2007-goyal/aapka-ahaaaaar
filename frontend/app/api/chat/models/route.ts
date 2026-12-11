export const dynamic = "force-dynamic";

import { jsonOk } from "@/lib/server/util";
import { LIGHTWEIGHT_MODELS } from "@/lib/server/chat";

export async function GET() {
  const hasGroqEnv = Boolean(process.env.GROQ_API_KEY);
  const hasGeminiEnv = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenaiEnv = Boolean(process.env.OPENAI_API_KEY);

  let ollamaModels: string[] = [];
  try {
    const res = await fetch("http://localhost:11434/api/tags", {
      signal: AbortSignal.timeout(1000),
    });
    if (res.ok) {
      const data = await res.json();
      ollamaModels = (data.models || []).map((m: any) => m.name);
    }
  } catch {
    // ignore
  }

  return jsonOk({
    models: LIGHTWEIGHT_MODELS,
    ollama_online: ollamaModels.length > 0,
    installed_ollama_models: ollamaModels,
    active_env_providers: {
      groq: hasGroqEnv,
      gemini: hasGeminiEnv,
      openai: hasOpenaiEnv,
      ollama: ollamaModels.length > 0,
    },
    default_model: ollamaModels.includes("apna-aahar-ai")
      ? "apna-aahar-ai"
      : "llama-3.1-8b-instant",
    benchmark: "1 meal = 280g (200g-300g FSSAI standard; 80kg = 286 meals)",
  });
}
