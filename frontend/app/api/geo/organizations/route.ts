export const dynamic = "force-dynamic";

import { q } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const city = url.searchParams.get("city");
  const type = url.searchParams.get("type");

  const where: string[] = [];
  const params: any[] = [];

  if (state) {
    params.push(`%${state}%`);
    where.push(`state ILIKE $${params.length}`);
  }
  if (city) {
    params.push(`%${city}%`);
    where.push(`city ILIKE $${params.length}`);
  }
  if (type) {
    params.push(type);
    where.push(`type = $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const rows = await q(
    `
    SELECT
      id,
      name,
      type,
      verified,
      address,
      state,
      city,
      district,
      pincode,
      latitude,
      longitude,
      capacity_meals,
      contact_phone,
      reliability_score
    FROM organizations
    ${whereSql}
    `,
    params
  );

  return jsonOk(rows);
}
