import { jsonOk, jsonError } from "@/lib/server/util";
import { executeAllocation } from "@/lib/server/matching";

// Port of POST /api/matching/allocate
export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}
    const batchId = body.batch_id;
    const allocations = Array.isArray(body.allocations) ? body.allocations : [];
    if (!batchId) return jsonError(422, { detail: "batch_id is required" });

    const created = await executeAllocation(
      batchId,
      allocations.map((a: any) => ({ receiver_id: a.receiver_id, meals: a.meals }))
    );
    return jsonOk({
      success: true,
      batch_id: batchId,
      allocated_receivers_count: created.length,
      status: "MATCHED",
      message: "Allocation successfully confirmed across receivers.",
    });
  } catch (e: any) {
    return jsonError(400, { detail: String(e?.message || e) });
  }
}
