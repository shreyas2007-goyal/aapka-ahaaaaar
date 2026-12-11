export const dynamic = "force-dynamic";

import { jsonOk } from "@/lib/server/util";

// Port of backend/app/api/analytics.py -> GET /api/analytics/b2b-insights

export async function GET() {
  return jsonOk({
    food_prepared_total_meals: 3850,
    surplus_identified_meals: 680,
    surplus_rescued_meals: 624,
    rescue_efficiency_pct: 91.8,
    waste_diverted_kg: 262.1,
    co2e_mitigated_kg: 655.2,
    highest_surplus_categories: [
      { category: "Rice & Biryani", surplus_pct: 42.5, avg_leftover_kg: 18.2 },
      { category: "Gravies, Dals & Curries", surplus_pct: 28.0, avg_leftover_kg: 12.0 },
      { category: "Breads, Naan & Roti", surplus_pct: 18.5, avg_leftover_kg: 8.0 },
      { category: "Desserts & Sweets", surplus_pct: 11.0, avg_leftover_kg: 4.5 },
    ],
    ai_prevention_recommendation: {
      insight_title: "AI Preparation Buffer Optimization (Loop B - Prevent Next Time)",
      observation:
        "Rice & Biryani dishes generate the highest surplus (42.5%) across events with 400+ guests.",
      recommended_action:
        "Reduce baseline rice preparation buffer from +15% to +6% for evening receptions.",
      estimated_annual_cost_savings_inr: 480000,
      confidence_score_pct: 91.0,
      is_operational_estimate: true,
    },
    social_impact_roi: {
      meals_rescued_total: 1240,
      people_nourished: 1240,
      logistics_cost_inr: 15500,
      cost_per_meal_rescued_inr: 12.5,
      social_return_multiplier: "8.2x Social Value Created per ₹1 Spent",
      section_80g_tax_shield_inr: 31000,
    },
  });
}
