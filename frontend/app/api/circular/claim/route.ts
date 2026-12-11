import { jsonOk, jsonError } from "@/lib/server/util";
import { claimCircularListing } from "@/lib/server/circular";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    if (typeof body.listing_id !== "string" || typeof body.buyer_name !== "string" || typeof body.buyer_type !== "string") {
      return jsonError(422, { detail: "listing_id, buyer_name, and buyer_type are required" });
    }

    try {
      const claimed = await claimCircularListing(body.listing_id, body.buyer_name, body.buyer_type);
      return jsonOk(claimed);
    } catch (err: any) {
      return jsonError(404, { detail: String(err?.message || err) });
    }
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
