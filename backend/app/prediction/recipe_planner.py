import math
from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class IngredientRequirement(BaseModel):
    name: str
    category: str  # GRAIN, PROTEIN_DAL, VEGETABLE, DAIRY, OIL_FAT, SPICE
    per_person_raw_grams: float
    total_raw_kg: float
    estimated_cost_inr: float
    wastage_mitigation_tip: str


class RecipePlanResult(BaseModel):
    menu_name: str
    expected_headcount: int
    total_raw_procurement_kg: float
    total_estimated_cooked_kg: float
    total_meals_yielded: int
    overprep_buffer_percentage: float
    overproduction_risk_status: str  # OPTIMAL, MODERATE_BUFFER, EXCESS_RISK
    ingredients: List[IngredientRequirement]
    estimated_procurement_budget_inr: float
    waste_prevention_notes: str


class RecipePlannerEngine:
    """
    AI Recipe & Pre-Production Procurement Planner.
    Calculates exact raw material procurement weights based on ICMR & FSSAI 280g/meal thali baseline,
    preventing kitchen over-prep before cooking starts.
    """

    MENU_RECIPES = {
        "north-indian-banquet": {
            "name": "North Indian Banquet (Biryani, Dal Makhani, Shahi Paneer)",
            "ingredients": [
                {"name": "Basmati Rice (Raw)", "category": "GRAIN", "grams": 75.0, "cost_per_kg": 90.0, "tip": "Pre-soak for 30m to increase grain expansion yield by 18%."},
                {"name": "Urad Dal / Kidney Beans (Raw)", "category": "PROTEIN_DAL", "grams": 40.0, "cost_per_kg": 120.0, "tip": "Batch pressure cooking prevents moisture loss."},
                {"name": "Fresh Paneer Blocks", "category": "DAIRY", "grams": 50.0, "cost_per_kg": 340.0, "tip": "Cut to 20mm cubes; store submerged in cold water to prevent surface oxidation."},
                {"name": "Seasonal Vegetables (Peas, Carrots, Onions)", "category": "VEGETABLE", "grams": 110.0, "cost_per_kg": 45.0, "tip": "Save vegetable peels & trimmings for stock/soup base."},
                {"name": "Refined Mustard Oil / Pure Ghee", "category": "OIL_FAT", "grams": 18.0, "cost_per_kg": 180.0, "tip": "Measure oil via volumetric dispenser instead of free pouring."},
                {"name": "Whole & Ground Spice Blend", "category": "SPICE", "grams": 10.0, "cost_per_kg": 400.0, "tip": "Use airtight sealed containers to preserve essential aromatics."}
            ]
        },
        "hostel-institutional-thali": {
            "name": "Hostel / Institutional Thali (Rice, Yellow Dal, Aloo Gobi, Roti)",
            "ingredients": [
                {"name": "Sona Masoori Rice (Raw)", "category": "GRAIN", "grams": 80.0, "cost_per_kg": 55.0, "tip": "Steam cooking ensures 2.4x mass yield."},
                {"name": "Wheat Atta (Flour for Roti)", "category": "GRAIN", "grams": 65.0, "cost_per_kg": 38.0, "tip": "Prepare dough in 2 split shifts to avoid dough souring."},
                {"name": "Arhar / Toor Dal (Raw)", "category": "PROTEIN_DAL", "grams": 35.0, "cost_per_kg": 135.0, "tip": "Simmer on low flame to avoid bottom scorch waste."},
                {"name": "Potatoes & Cauliflower (Aloo Gobi)", "category": "VEGETABLE", "grams": 120.0, "cost_per_kg": 30.0, "tip": "Use mechanical peeling to reduce trim loss from 14% to 4%."},
                {"name": "Refined Vegetable Oil", "category": "OIL_FAT", "grams": 14.0, "cost_per_kg": 130.0, "tip": "Use measured ladles for tadka tempering."},
                {"name": "Turmeric, Cumin & Salt Blend", "category": "SPICE", "grams": 8.0, "cost_per_kg": 250.0, "tip": "Standardized spice premix prevents over-seasoning errors."}
            ]
        },
        "corporate-healthy-buffet": {
            "name": "Corporate Wellness Lunch (Brown Rice, Rajma, Mixed Greens, Curd)",
            "ingredients": [
                {"name": "Brown Rice (Raw)", "category": "GRAIN", "grams": 70.0, "cost_per_kg": 85.0, "tip": "Controlled steam boiling yields consistent portion weights."},
                {"name": "Chitra Rajma (Raw)", "category": "PROTEIN_DAL", "grams": 45.0, "cost_per_kg": 140.0, "tip": "Overnight soaking reduces cooking energy by 40%."},
                {"name": "Steamed Broccoli & French Beans", "category": "VEGETABLE", "grams": 130.0, "cost_per_kg": 70.0, "tip": "Flash-steam in combi-ovens right before serving."},
                {"name": "Low-Fat Probiotic Curd / Dahi", "category": "DAIRY", "grams": 60.0, "cost_per_kg": 65.0, "tip": "Keep refrigerated at <4°C until serving line opens."},
                {"name": "Cold-Pressed Olive / Sesame Oil", "category": "OIL_FAT", "grams": 12.0, "cost_per_kg": 280.0, "tip": "Spray nozzles prevent oil pooling in food pans."}
            ]
        }
    }

    @classmethod
    def calculate_plan(
        cls,
        menu_key: str,
        headcount: int,
        buffer_pct: float = 5.0
    ) -> RecipePlanResult:
        recipe = cls.MENU_RECIPES.get(menu_key, cls.MENU_RECIPES["north-indian-banquet"])
        effective_headcount = headcount * (1.0 + (buffer_pct / 100.0))

        ingredient_results = []
        total_raw_kg = 0.0
        total_cost = 0.0

        for item in recipe["ingredients"]:
            raw_kg = round((item["grams"] * effective_headcount) / 1000.0, 2)
            cost = round(raw_kg * item["cost_per_kg"], 2)
            total_raw_kg += raw_kg
            total_cost += cost

            ingredient_results.append(IngredientRequirement(
                name=item["name"],
                category=item["category"],
                per_person_raw_grams=item["grams"],
                total_raw_kg=raw_kg,
                estimated_cost_inr=cost,
                wastage_mitigation_tip=item["tip"]
            ))

        # 1 kg raw input expands to approx 1.8x - 2.2x cooked food depending on water absorption
        cooked_yield_kg = round(total_raw_kg * 1.85, 1)
        meals_yield = int(cooked_yield_kg / 0.280)  # FSSAI 280g standard

        if buffer_pct <= 7.0:
            risk = "OPTIMAL"
            notes = "Calibrated within FSSAI sustainable buffer envelope (5-7%). Minimal waste risk."
        elif buffer_pct <= 14.0:
            risk = "MODERATE_BUFFER"
            notes = "Buffer exceeds recommended lean margin. Monitor actual walk-ins at mid-shift."
        else:
            risk = "EXCESS_RISK"
            notes = "High surplus probability! Recommended to split cooking into 2 staggered batches."

        return RecipePlanResult(
            menu_name=recipe["name"],
            expected_headcount=headcount,
            total_raw_procurement_kg=round(total_raw_kg, 1),
            total_estimated_cooked_kg=cooked_yield_kg,
            total_meals_yielded=meals_yield,
            overprep_buffer_percentage=buffer_pct,
            overproduction_risk_status=risk,
            ingredients=ingredient_results,
            estimated_procurement_budget_inr=round(total_cost, 2),
            waste_prevention_notes=notes
        )
