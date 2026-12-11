import { jsonOk, round } from "@/lib/server/util";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const batchId = body.batch_id ?? "AA-2026-00081";
  const donorName =
    body.donor_name ?? "Grand Crystal Banquet & Convention";
  const mealsRescued = Number(body.meals_rescued ?? 80);

  return jsonOk({
    success: true,
    donor_name: donorName,
    meals_rescued: mealsRescued,
    food_waste_avoided_kg: round(mealsRescued * 0.42, 1),
    co2_saved_kg: round(mealsRescued * 0.84, 1),
    certificate_id: `80G-CSR-${batchId.slice(-6)}`,
    story_dimensions: "1080x1920",
    message:
      "Instagram Impact Story and 80G CSR Certificate ready for sharing.",
  });
}
