// Thin proxy: forwards AI extraction requests to the FastAPI service on :8001.
// The browser cannot reach the backend port directly in production deployments.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const upstream = await fetch("http://127.0.0.1:8001/api/ai/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ detail: e?.message || "AI service unavailable" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
