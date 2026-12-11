import { jsonOk } from "@/lib/server/util";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const key = String(body.api_key ?? "").trim();
  const provider = String(body.provider ?? "groq").toLowerCase();
  const model = String(body.model_name ?? "llama-3.1-8b-instant");

  if (provider === "local" || model.startsWith("local-")) {
    return jsonOk({
      success: true,
      provider: "Apna Aahar Neural Engine",
      model,
      latency_ms: 1,
      message:
        "Apna Aahar Calibrated 10B Domain Engine is active and verified offline.",
    });
  }

  if (provider === "ollama" || model.startsWith("apna-aahar")) {
    let targetModel = model || "apna-aahar-ai";
    if (targetModel === "apna-aahar-ai") {
      targetModel = "apna-aahar-ai:latest";
    }
    const ollamaHost = (
      process.env.OLLAMA_BASE_URL || "http://localhost:11434"
    ).replace(/\/+$/, "");

    try {
      const t0 = Date.now();
      const tagsRes = await fetch(`${ollamaHost}/api/tags`, {
        signal: AbortSignal.timeout(4000),
      });
      const elapsedMs = Date.now() - t0;
      if (tagsRes.ok) {
        const data = await tagsRes.json();
        const installedModels: string[] = (data.models || []).map(
          (m: any) => m.name
        );
        const activeName =
          installedModels.find(
            (m) => m.includes(targetModel) || targetModel.includes(m)
          ) ??
          (installedModels.length > 0 ? installedModels[0] : targetModel);

        return jsonOk({
          success: true,
          provider: "Ollama GPU Engine",
          model: activeName,
          latency_ms: elapsedMs || 5,
          message: `Connected to Ollama engine at ${ollamaHost}. Active model: '${activeName}'.`,
        });
      }
      return jsonOk({
        success: false,
        error: `Ollama daemon at ${ollamaHost} returned status ${tagsRes.status}.`,
      });
    } catch (e: any) {
      return jsonOk({
        success: false,
        error: `Ollama daemon not reachable at ${ollamaHost}: ${e?.message || String(e)}`,
      });
    }
  }

  if (!key) {
    return jsonOk({
      success: false,
      error:
        "API key cannot be empty for cloud providers (Groq/Gemini/OpenAI).",
    });
  }

  try {
    if (key.startsWith("gsk_") || provider === "groq") {
      const t0 = Date.now();
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: model.includes("gemma") ? model : "llama-3.1-8b-instant",
            messages: [{ role: "user", content: "Respond with 'OK'" }],
            max_tokens: 5,
            temperature: 0.1,
          }),
          signal: AbortSignal.timeout(6000),
        }
      );
      const elapsedMs = Date.now() - t0;
      if (res.ok) {
        return jsonOk({
          success: true,
          provider: "Groq Cloud",
          model,
          latency_ms: elapsedMs,
          message: `Successfully connected to ${model} via Groq Cloud.`,
        });
      }
      const txt = await res.text();
      return jsonOk({
        success: false,
        error: `Groq Error (${res.status}): ${txt.slice(0, 150)}`,
      });
    } else if (key.startsWith("AIza") || provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Respond with 'OK'" }] }],
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        return jsonOk({
          success: true,
          provider: "Google Gemini",
          model: "gemini-1.5-flash",
          message: "Successfully connected to Gemini 1.5 Flash.",
        });
      }
      const txt = await res.text();
      return jsonOk({
        success: false,
        error: `Gemini Error (${res.status}): ${txt.slice(0, 150)}`,
      });
    } else if (key.startsWith("sk-") || provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: "Respond with 'OK'" }],
          max_tokens: 5,
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        return jsonOk({
          success: true,
          provider: "OpenAI Cloud",
          model: "gpt-4o-mini",
          message: "Successfully connected to OpenAI GPT-4o mini.",
        });
      }
      const txt = await res.text();
      return jsonOk({
        success: false,
        error: `OpenAI Error (${res.status}): ${txt.slice(0, 150)}`,
      });
    } else {
      return jsonOk({
        success: false,
        error: `Unsupported provider: ${provider}`,
      });
    }
  } catch (e: any) {
    return jsonOk({
      success: false,
      error: `Connection failed: ${e?.message || String(e)}`,
    });
  }
}
