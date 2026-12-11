export const dynamic = "force-dynamic";

import { q, one, exec, nowUtc } from "@/lib/server/db";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  const events = await q(`SELECT * FROM events ORDER BY created_at DESC`);
  const results = [];
  for (const e of events) {
    const donor = await one(`SELECT name FROM organizations WHERE id = $1`, [
      e.donor_id,
    ]);
    results.push({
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
  return jsonOk(results);
}

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const nowStr = nowUtc();
  const mmddhhmm =
    nowStr.slice(5, 7) +
    nowStr.slice(8, 10) +
    nowStr.slice(11, 13) +
    nowStr.slice(14, 16);
  const eventId = `evt-2026-${mmddhhmm}`;

  const donorId = body.donor_id ?? "org-banquet-01";
  const eventName = body.event_name ?? "";
  const eventType = body.event_type ?? "WEDDING";
  const expectedGuests = Number(body.expected_guests ?? 800);
  const actualGuests = Number(body.actual_guests ?? 670);
  const foodPreparedMeals = Number(body.food_prepared_meals ?? 850);
  const menuDescription =
    body.menu_description !== undefined
      ? body.menu_description
      : "North Indian Veg Buffet (Biryani, Dal, Paneer)";
  const venueId = body.venue_id ?? null;

  await exec(
    `INSERT INTO events (id, donor_id, venue_id, event_name, event_type, expected_guests, actual_guests, start_time, menu_description, food_prepared_meals, status, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',$8)`,
    [
      eventId,
      donorId,
      venueId,
      eventName,
      eventType,
      expectedGuests,
      actualGuests,
      nowStr,
      menuDescription,
      foodPreparedMeals,
    ]
  );

  const donor = await one(`SELECT name FROM organizations WHERE id = $1`, [
    donorId,
  ]);

  return jsonOk({
    id: eventId,
    donor_id: donorId,
    donor_name: donor ? donor.name : "Banquet Donor",
    event_name: eventName,
    event_type: eventType,
    expected_guests: expectedGuests,
    actual_guests: actualGuests,
    food_prepared_meals: foodPreparedMeals,
    menu_description: menuDescription ?? null,
    status: "ACTIVE",
    created_at: nowStr,
  });
}
