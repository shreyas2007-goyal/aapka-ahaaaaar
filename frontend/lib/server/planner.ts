import { round } from "./util";

export const DEFAULT_INSTITUTIONS = [
  {
    id: "inst-hostel-a",
    name: "Hostel A",
    campus: "IIT Delhi Central Campus",
    city: "New Delhi",
    capacity_meals: 500,
    timezone: "Asia/Kolkata",
    active: true,
  },
  {
    id: "inst-hostel-b",
    name: "Hostel B - North Wing",
    campus: "Delhi University North Campus",
    city: "New Delhi",
    capacity_meals: 450,
    timezone: "Asia/Kolkata",
    active: true,
  },
  {
    id: "inst-staff-dining",
    name: "Staff Dining Hall",
    campus: "AIIMS Resident Campus",
    city: "New Delhi",
    capacity_meals: 350,
    timezone: "Asia/Kolkata",
    active: true,
  },
  {
    id: "inst-central-kitchen",
    name: "Central Campus Kitchen",
    campus: "DTU Bawana Campus",
    city: "New Delhi",
    capacity_meals: 800,
    timezone: "Asia/Kolkata",
    active: true,
  },
  {
    id: "inst-haldwani-mbpg",
    name: "MBPG College Central Canteen",
    campus: "MBPG Campus",
    city: "Haldwani",
    capacity_meals: 600,
    timezone: "Asia/Kolkata",
    active: true,
  },
  {
    id: "inst-haldwani-amrapali",
    name: "Amrapali Institute Training Kitchen",
    campus: "Amrapali Shiksha Nagar",
    city: "Haldwani",
    capacity_meals: 550,
    timezone: "Asia/Kolkata",
    active: true,
  },
];

export const DEFAULT_SERVICES = [
  { id: "srv-breakfast", name: "Breakfast", time: "08:00 AM", active: true, archived: false, order: 1 },
  { id: "srv-lunch", name: "Lunch", time: "01:00 PM", active: true, archived: false, order: 2 },
  { id: "srv-snacks", name: "Evening Snacks", time: "04:30 PM", active: true, archived: false, order: 3 },
  { id: "srv-dinner", name: "Dinner", time: "08:00 PM", active: true, archived: false, order: 4 },
];

export const RECIPE_LIBRARY = [
  {
    recipe_id: "rec-rice",
    name: "Steamed Rice",
    name_hi: "उबले चावल",
    category: "Grains",
    yield_servings: 1,
    ingredients: [
      { name: "Rice (Raw Sona Masoori)", grams: 90.0, cost_per_kg: 65.0, unit: "g" },
    ],
    instructions: "Rinse twice, soak 20m, 1:2 water ratio.",
  },
  {
    recipe_id: "rec-dal",
    name: "Dry dal",
    name_hi: "पीली अरहर दाल",
    category: "Lentils",
    yield_servings: 1,
    ingredients: [
      { name: "Dry Toor Dal", grams: 40.0, cost_per_kg: 130.0, unit: "g" },
    ],
    instructions: "Pressure cook 3 whistles with turmeric and rock salt.",
  },
  {
    recipe_id: "rec-veg",
    name: "Vegetables, raw",
    name_hi: "सब्जियां (मिश्रित)",
    category: "Vegetables",
    yield_servings: 1,
    ingredients: [
      { name: "Mixed Seasonal Vegetables", grams: 120.0, cost_per_kg: 40.0, unit: "g" },
    ],
    instructions: "Diced 15mm; steam sauté with cumin tempering.",
  },
  {
    recipe_id: "rec-roti",
    name: "Whole Wheat Tawa Roti",
    name_hi: "तवा रोटी (गेहूं)",
    category: "Breads",
    yield_servings: 1,
    ingredients: [
      { name: "Wheat Atta (Whole Grain)", grams: 60.0, cost_per_kg: 38.0, unit: "g" },
    ],
    instructions: "Knead soft dough, rest 20m, 2 rotis per portion.",
  },
  {
    recipe_id: "rec-paneer",
    name: "Shahi Paneer Curry",
    name_hi: "शाही पनीर",
    category: "Dairy",
    yield_servings: 1,
    ingredients: [
      { name: "Fresh Dairy Paneer", grams: 55.0, cost_per_kg: 340.0, unit: "g" },
      { name: "Tomato & Cashew Gravy", grams: 70.0, cost_per_kg: 95.0, unit: "g" },
    ],
    instructions: "Simmer lightly fried paneer cubes in mild tomato-cashew gravy.",
  },
  {
    recipe_id: "rec-makhani",
    name: "Dal Makhani",
    name_hi: "दाल मखनी",
    category: "Lentils",
    yield_servings: 1,
    ingredients: [
      { name: "Black Urad & Rajma", grams: 45.0, cost_per_kg: 140.0, unit: "g" },
      { name: "Butter & Cream", grams: 12.0, cost_per_kg: 420.0, unit: "g" },
    ],
    instructions: "Slow simmer for 6 hours with butter and cream finish.",
  },
  {
    recipe_id: "rec-biryani",
    name: "Vegetable Dum Biryani",
    name_hi: "वेज दम बिरयानी",
    category: "Grains",
    yield_servings: 1,
    ingredients: [
      { name: "Basmati Long Grain Rice", grams: 85.0, cost_per_kg: 95.0, unit: "g" },
      { name: "Biryani Vegetables", grams: 75.0, cost_per_kg: 50.0, unit: "g" },
    ],
    instructions: "Layer par-boiled basmati rice and saffron-infused spiced vegetables; seal on dum.",
  },
];

export const DEFAULT_MENUS = [
  {
    id: "menu-rice-dal-veg",
    name: "Rice, dal & vegetables",
    category: "Standard Thali",
    dishes: [
      {
        id: "dish-rice",
        name: "Rice",
        recipe_id: "rec-rice",
        category: "Grains",
        portion_grams: 90.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [{ name: "Rice (Raw Sona Masoori)", grams: 90.0, cost_per_kg: 65.0 }],
      },
      {
        id: "dish-dal",
        name: "Dry dal",
        recipe_id: "rec-dal",
        category: "Lentils",
        portion_grams: 40.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [{ name: "Dry Toor Dal", grams: 40.0, cost_per_kg: 130.0 }],
      },
      {
        id: "dish-veg",
        name: "Vegetables, raw",
        recipe_id: "rec-veg",
        category: "Vegetables",
        portion_grams: 120.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [{ name: "Mixed Seasonal Vegetables", grams: 120.0, cost_per_kg: 40.0 }],
      },
    ],
  },
  {
    id: "menu-north-indian",
    name: "North Indian Thali",
    category: "Special",
    dishes: [
      {
        id: "dish-roti",
        name: "Whole Wheat Tawa Roti",
        recipe_id: "rec-roti",
        category: "Breads",
        portion_grams: 60.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [{ name: "Wheat Atta (Whole Grain)", grams: 60.0, cost_per_kg: 38.0 }],
      },
      {
        id: "dish-makhani",
        name: "Dal Makhani",
        recipe_id: "rec-makhani",
        category: "Lentils",
        portion_grams: 45.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [
          { name: "Black Urad & Rajma", grams: 45.0, cost_per_kg: 140.0 },
          { name: "Butter & Cream", grams: 12.0, cost_per_kg: 420.0 },
        ],
      },
      {
        id: "dish-paneer",
        name: "Shahi Paneer Curry",
        recipe_id: "rec-paneer",
        category: "Dairy",
        portion_grams: 55.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: [
          { name: "Fresh Dairy Paneer", grams: 55.0, cost_per_kg: 340.0 },
          { name: "Tomato & Cashew Gravy", grams: 70.0, cost_per_kg: 95.0 },
        ],
      },
    ],
  },
];

export const INITIAL_PLANS = [
  {
    id: "plan-hostel-a-tomorrow-din",
    kitchen: "Hostel A",
    service_date: "Tomorrow",
    meal_service: "Dinner",
    menu_id: "menu-rice-dal-veg",
    menu_name: "Rice, dal & vegetables",
    attendance: {
      totalEnrolled: 500,
      away: 40,
      mealOptOuts: 20,
      confirmedDining: 280,
      confirmedSkipping: 30,
      additionalDiners: 12,
      undecidedProbability: 0.8,
      bufferRate: 0.03,
      probabilitySource: "Manual assumption",
    },
    dishes: [
      {
        id: null,
        name: "Steamed Rice",
        recipe_id: "rec-steamed-rice",
        category: "Main",
        portion_grams: 90.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: null,
      },
      {
        id: null,
        name: "Dry dal",
        recipe_id: "rec-toor-dal",
        category: "Main",
        portion_grams: 90.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: null,
      },
      {
        id: null,
        name: "Vegetables, raw",
        recipe_id: "rec-seasonal-sabzi",
        category: "Main",
        portion_grams: 90.0,
        unit: "g",
        participation_rate: 100.0,
        is_alternative: false,
        ingredients: null,
      },
    ],
    preparation_result: {
      eligible: 440,
      undecided: 130,
      expected_diners: 396.0,
      expected_diners_rounded: 396,
      buffer_portions: 12,
      recommended_meals: 408,
      resolved_responses: 310,
      response_coverage: 70.4545,
    },
    ingredients: [
      {
        id: "steamed-rice",
        name: "Steamed Rice",
        per_meal_grams: 90.0,
        total_grams: 36720.0,
        total_kg: 36.72,
        cost_per_kg: 65.0,
        estimated_cost_inr: 2386.8,
        stock_on_hand_kg: null,
        net_purchase_kg: 36.72,
      },
      {
        id: "dry-dal",
        name: "Dry dal",
        per_meal_grams: 90.0,
        total_grams: 36720.0,
        total_kg: 36.72,
        cost_per_kg: 65.0,
        estimated_cost_inr: 2386.8,
        stock_on_hand_kg: null,
        net_purchase_kg: 36.72,
      },
      {
        id: "vegetables,-raw",
        name: "Vegetables, raw",
        per_meal_grams: 90.0,
        total_grams: 36720.0,
        total_kg: 36.72,
        cost_per_kg: 65.0,
        estimated_cost_inr: 2386.8,
        stock_on_hand_kg: null,
        net_purchase_kg: 36.72,
      },
    ],
    revision: 5,
    status: "COMPLETED",
    created_at: "2026-09-13T17:46:52.946991",
    updated_at: "2026-09-13T17:56:07.967702",
    actuals: {
      actual_diners: 392,
      prepared_portions: null,
      served_portions: null,
      unserved_surplus_portions: 16,
      plate_waste_kg: 3.4,
      stockout_shortage_portions: 0,
      notes: null,
      recorded_at: "2026-09-13T17:56:07.967668",
      comparison: {
        planned_diners: 396,
        actual_diners: 392,
        variance_diners: -4,
        planned_meals: 408,
        prepared_portions: 408,
        unserved_surplus_portions: 16,
        plate_waste_kg: 3.4,
        stockout_shortage_portions: 0,
        efficiency_percentage: 96.08,
      },
    },
  },
];

let memoryStorage: Record<string, any> | null = null;

export function loadStorage(): Record<string, any> {
  if (memoryStorage) {
    return memoryStorage;
  }
  memoryStorage = {
    institutions: structuredClone(DEFAULT_INSTITUTIONS),
    services: structuredClone(DEFAULT_SERVICES),
    recipes: structuredClone(RECIPE_LIBRARY),
    menus: structuredClone(DEFAULT_MENUS),
    plans: structuredClone(INITIAL_PLANS),
  };
  return memoryStorage;
}

export function saveStorage(data: Record<string, any>): void {
  memoryStorage = data;
}

export function calculateAuthoritativeAttendance(params: {
  total_enrolled: number;
  away: number;
  meal_opt_outs: number;
  confirmed_dining: number;
  confirmed_skipping: number;
  additional_diners: number;
  undecided_probability: number;
  buffer_rate: number;
}) {
  const A = params.away + params.meal_opt_outs;
  const eligible = Math.max(0, params.total_enrolled - A);
  const undecided = Math.max(0, eligible - params.confirmed_dining - params.confirmed_skipping);
  const expected_diners =
    params.confirmed_dining + undecided * params.undecided_probability + params.additional_diners;

  const buffer_portions = Math.ceil(expected_diners * params.buffer_rate);
  const recommended_meals = Math.ceil(expected_diners * (1.0 + params.buffer_rate));

  const resolved_responses = params.confirmed_dining + params.confirmed_skipping;
  const response_coverage = eligible > 0 ? (resolved_responses / eligible) * 100.0 : 0.0;

  return {
    eligible,
    undecided,
    expected_diners: round(expected_diners, 2),
    expected_diners_rounded: Math.round(expected_diners),
    buffer_portions,
    recommended_meals,
    resolved_responses,
    response_coverage: round(response_coverage, 4),
  };
}

export function computeIngredientRequirements(
  dishes: Array<Record<string, any>>,
  recommended_meals: number
) {
  const raw_map: Record<string, Record<string, any>> = {};

  for (const dish of dishes) {
    const participation = (dish.participation_rate ?? 100.0) / 100.0;
    const dish_servings = Math.ceil(recommended_meals * participation);
    let ingredients: Array<Record<string, any>> = dish.ingredients || [];

    if (!ingredients.length) {
      const portion_g = dish.portion_grams ?? 90.0;
      const ing_name = dish.name ?? "Main Dish";
      const cost_kg = 65.0;
      ingredients = [{ name: ing_name, grams: portion_g, cost_per_kg: cost_kg }];
    }

    for (const ing of ingredients) {
      const name = ing.name || ing.item || dish.name || "Ingredient";
      const grams = Number(ing.grams ?? ing.grams_per_meal ?? 90.0);
      const cost_per_kg = Number(ing.cost_per_kg ?? 65.0);
      const recipe_yield = Number(ing.recipe_yield ?? 1.0);
      const required_raw_g = (dish_servings * grams) / recipe_yield;

      if (!raw_map[name]) {
        raw_map[name] = {
          id: name.toLowerCase().replace(/ /g, "-"),
          name,
          per_meal_grams: grams,
          total_grams: 0.0,
          total_kg: 0.0,
          cost_per_kg,
          estimated_cost_inr: 0.0,
          stock_on_hand_kg: null,
          net_purchase_kg: null,
        };
      }
      raw_map[name].total_grams += required_raw_g;
    }
  }

  return Object.values(raw_map).map((ing) => {
    const total_kg = round(ing.total_grams / 1000.0, 2);
    const cost = round(total_kg * ing.cost_per_kg, 2);
    return {
      ...ing,
      total_kg,
      estimated_cost_inr: cost,
      net_purchase_kg: total_kg,
    };
  });
}

export const MENU_RECIPES: Record<
  string,
  {
    name: string;
    ingredients: Array<{
      name: string;
      category: string;
      grams: number;
      cost_per_kg: number;
      tip: string;
    }>;
  }
> = {
  "north-indian-banquet": {
    name: "North Indian Banquet (Biryani, Dal Makhani, Shahi Paneer)",
    ingredients: [
      { name: "Basmati Rice (Raw)", category: "GRAIN", grams: 75.0, cost_per_kg: 90.0, tip: "Pre-soak for 30m to increase grain expansion yield by 18%." },
      { name: "Urad Dal / Kidney Beans (Raw)", category: "PROTEIN_DAL", grams: 40.0, cost_per_kg: 120.0, tip: "Batch pressure cooking prevents moisture loss." },
      { name: "Fresh Paneer Blocks", category: "DAIRY", grams: 50.0, cost_per_kg: 340.0, tip: "Cut to 20mm cubes; store submerged in cold water to prevent surface oxidation." },
      { name: "Seasonal Vegetables (Peas, Carrots, Onions)", category: "VEGETABLE", grams: 110.0, cost_per_kg: 45.0, tip: "Save vegetable peels & trimmings for stock/soup base." },
      { name: "Refined Mustard Oil / Pure Ghee", category: "OIL_FAT", grams: 18.0, cost_per_kg: 180.0, tip: "Measure oil via volumetric dispenser instead of free pouring." },
      { name: "Whole & Ground Spice Blend", category: "SPICE", grams: 10.0, cost_per_kg: 400.0, tip: "Use airtight sealed containers to preserve essential aromatics." },
    ],
  },
  "hostel-institutional-thali": {
    name: "Hostel / Institutional Thali (Rice, Yellow Dal, Aloo Gobi, Roti)",
    ingredients: [
      { name: "Sona Masoori Rice (Raw)", category: "GRAIN", grams: 80.0, cost_per_kg: 55.0, tip: "Steam cooking ensures 2.4x mass yield." },
      { name: "Wheat Atta (Flour for Roti)", category: "GRAIN", grams: 65.0, cost_per_kg: 38.0, tip: "Prepare dough in 2 split shifts to avoid dough souring." },
      { name: "Arhar / Toor Dal (Raw)", category: "PROTEIN_DAL", grams: 35.0, cost_per_kg: 135.0, tip: "Simmer on low flame to avoid bottom scorch waste." },
      { name: "Potatoes & Cauliflower (Aloo Gobi)", category: "VEGETABLE", grams: 120.0, cost_per_kg: 30.0, tip: "Use mechanical peeling to reduce trim loss from 14% to 4%." },
      { name: "Refined Vegetable Oil", category: "OIL_FAT", grams: 14.0, cost_per_kg: 130.0, tip: "Use measured ladles for tadka tempering." },
      { name: "Turmeric, Cumin & Salt Blend", category: "SPICE", grams: 8.0, cost_per_kg: 250.0, tip: "Standardized spice premix prevents over-seasoning errors." },
    ],
  },
  "corporate-healthy-buffet": {
    name: "Corporate Wellness Lunch (Brown Rice, Rajma, Mixed Greens, Curd)",
    ingredients: [
      { name: "Brown Rice (Raw)", category: "GRAIN", grams: 70.0, cost_per_kg: 85.0, tip: "Controlled steam boiling yields consistent portion weights." },
      { name: "Chitra Rajma (Raw)", category: "PROTEIN_DAL", grams: 45.0, cost_per_kg: 140.0, tip: "Overnight soaking reduces cooking energy by 40%." },
      { name: "Steamed Broccoli & French Beans", category: "VEGETABLE", grams: 130.0, cost_per_kg: 70.0, tip: "Flash-steam in combi-ovens right before serving." },
      { name: "Low-Fat Probiotic Curd / Dahi", category: "DAIRY", grams: 60.0, cost_per_kg: 65.0, tip: "Keep refrigerated at <4°C until serving line opens." },
      { name: "Cold-Pressed Olive / Sesame Oil", category: "OIL_FAT", grams: 12.0, cost_per_kg: 280.0, tip: "Spray nozzles prevent oil pooling in food pans." },
    ],
  },
};

export function calculateProcurementPlan(
  menu_key: string,
  headcount: number,
  buffer_pct = 5.0
) {
  const recipe = MENU_RECIPES[menu_key] || MENU_RECIPES["north-indian-banquet"];
  const effective_headcount = headcount * (1.0 + buffer_pct / 100.0);

  const ingredients = [];
  let total_raw_kg = 0.0;
  let total_cost = 0.0;

  for (const item of recipe.ingredients) {
    const raw_kg = round((item.grams * effective_headcount) / 1000.0, 2);
    const cost = round(raw_kg * item.cost_per_kg, 2);
    total_raw_kg += raw_kg;
    total_cost += cost;

    ingredients.push({
      name: item.name,
      category: item.category,
      per_person_raw_grams: item.grams,
      total_raw_kg: raw_kg,
      estimated_cost_inr: cost,
      wastage_mitigation_tip: item.tip,
    });
  }

  const cooked_yield_kg = round(total_raw_kg * 1.85, 1);
  const meals_yield = Math.floor(cooked_yield_kg / 0.28);

  let risk = "OPTIMAL";
  let notes = "Calibrated within FSSAI sustainable buffer envelope (5-7%). Minimal waste risk.";
  if (buffer_pct <= 7.0) {
    risk = "OPTIMAL";
    notes = "Calibrated within FSSAI sustainable buffer envelope (5-7%). Minimal waste risk.";
  } else if (buffer_pct <= 14.0) {
    risk = "MODERATE_BUFFER";
    notes = "Buffer exceeds recommended lean margin. Monitor actual walk-ins at mid-shift.";
  } else {
    risk = "EXCESS_RISK";
    notes = "High surplus probability! Recommended to split cooking into 2 staggered batches.";
  }

  return {
    menu_name: recipe.name,
    expected_headcount: headcount,
    total_raw_procurement_kg: round(total_raw_kg, 1),
    total_estimated_cooked_kg: cooked_yield_kg,
    total_meals_yielded: meals_yield,
    overprep_buffer_percentage: buffer_pct,
    overproduction_risk_status: risk,
    ingredients,
    estimated_procurement_budget_inr: round(total_cost, 2),
    waste_prevention_notes: notes,
  };
}
