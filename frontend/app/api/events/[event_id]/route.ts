export const dynamic = "force-dynamic";

import { one } from "@/lib/server/db";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(
  _req: Request,
  ctx: { params: Record<string, string> }
) {
  const { event_id } = ctx.params;
  const e = await one(`SELECT * FROM events WHERE id = $1`, [event_id]);
  if (!e) {
    return jsonError(404, { detail: "Event not found" });
  }

  const donor = await one(`SELECT name FROM organizations WHERE id = $1`, [
    e.donor_id,
  ]);

  return jsonOk({
    id: e.id,
    donor_id: e.donor_id,
    donor_name: donor ? donor.name : "Banquet Donor",
    event_name: e.event_name,
    event_type: e.event_type,
    expected_guests: e.expected_guests,
    actual_guests: e.actual_guests,
    food_prepared_meals: e.food_prepared_meals,
    menu_description: e.menu_description ?? null,
    status: e.status,
    created_at: e.created_at,
  });
}
