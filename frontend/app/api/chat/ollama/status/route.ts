export const dynamic = "force-dynamic";

import { jsonOk, round } from "@/lib/server/util";

export async function GET() {
  try {
    const res = await fetch("http://localhost:11434/api/tags", {
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = await res.json();
      const raw = data.models || [];
      const models = raw.map((m: any) => ({
        name: m.name,
        size_gb: round((m.size || 0) / 1024 ** 3, 2),
        parameter_size: m.details?.parameter_size ?? "unknown",
        quantization: m.details?.quantization_level ?? "Q4",
      }));
      return jsonOk({
        online: true,
        host: "http://localhost:11434",
        models,
        count: models.length,
        active_recommended: models.some((m: any) => m.name === "apna-aahar-ai")
          ? "apna-aahar-ai"
          : models.length > 0
            ? models[0].name
            : null,
      });
    }
  } catch {
    // ignore
  }

  return jsonOk({
    online: false,
    host: "http://localhost:11434",
    models: [],
    count: 0,
    error: "Ollama daemon not reachable at http://localhost:11434",
  });
}
