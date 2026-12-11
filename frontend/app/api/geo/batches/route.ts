export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk, round } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const city = url.searchParams.get("city");
  const status = url.searchParams.get("status");

  const where: string[] = [];
  const params: any[] = [];

  if (state) {
    params.push(`%${state}%`);
    where.push(`o.state ILIKE $${params.length}`);
  }
  if (city) {
    params.push(`%${city}%`);
    where.push(`o.city ILIKE $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`b.status = $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const rows = await q(
    `
    SELECT
      b.id,
      b.donor_id,
      COALESCE(o.name, 'Banquet Donor') AS donor_name,
      COALESCE(o.city, 'Haldwani') AS donor_city,
      COALESCE(o.state, 'Uttarakhand') AS donor_state,
      COALESCE(o.address, '') AS donor_address,
      COALESCE(o.latitude, 0.0) AS latitude,
      COALESCE(o.longitude, 0.0) AS longitude,
      b.food_name,
      b.estimated_meals,
      b.status,
      b.urgency,
      b.reported_at,
      b.rescue_deadline
    FROM food_batches b
    JOIN organizations o ON b.donor_id = o.id
    ${whereSql}
    `,
    params
  );

  const res = rows.map((b: any) => ({
    id: b.id,
    donor_id: b.donor_id,
    donor_name: b.donor_name,
    donor_city: b.donor_city,
    donor_state: b.donor_state,
    donor_address: b.donor_address,
    latitude: b.latitude,
    longitude: b.longitude,
    food_name: b.food_name,
    estimated_meals: b.estimated_meals,
    weight_kg: round(b.estimated_meals * 0.28, 1),
    status: b.status,
    urgency: b.urgency,
    reported_at: b.reported_at ?? null,
    rescue_deadline: b.rescue_deadline ?? null,
  }));

  return jsonOk(res);
}
