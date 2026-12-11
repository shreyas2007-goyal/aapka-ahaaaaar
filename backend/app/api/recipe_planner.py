import os
import json
import math
import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/planner", tags=["AI Recipe & Procurement Planning"])

DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "meal_plans.json")

DEFAULT_INSTITUTIONS = [
    {
        "id": "inst-hostel-a",
        "name": "Hostel A",
        "campus": "IIT Delhi Central Campus",
        "city": "New Delhi",
        "capacity_meals": 500,
        "timezone": "Asia/Kolkata",
        "active": True
    },
    {
        "id": "inst-hostel-b",
        "name": "Hostel B - North Wing",
        "campus": "Delhi University North Campus",
        "city": "New Delhi",
        "capacity_meals": 450,
        "timezone": "Asia/Kolkata",
        "active": True
    },
    {
        "id": "inst-staff-dining",
        "name": "Staff Dining Hall",
        "campus": "AIIMS Resident Campus",
        "city": "New Delhi",
        "capacity_meals": 350,
        "timezone": "Asia/Kolkata",
        "active": True
    },
    {
        "id": "inst-central-kitchen",
        "name": "Central Campus Kitchen",
        "campus": "DTU Bawana Campus",
        "city": "New Delhi",
        "capacity_meals": 800,
        "timezone": "Asia/Kolkata",
        "active": True
    },
    {
        "id": "inst-haldwani-mbpg",
        "name": "MBPG College Central Canteen",
        "campus": "MBPG Campus",
        "city": "Haldwani",
        "capacity_meals": 600,
        "timezone": "Asia/Kolkata",
        "active": True
    },
    {
        "id": "inst-haldwani-amrapali",
        "name": "Amrapali Institute Training Kitchen",
        "campus": "Amrapali Shiksha Nagar",
        "city": "Haldwani",
        "capacity_meals": 550,
        "timezone": "Asia/Kolkata",
        "active": True
    }
]

DEFAULT_SERVICES = [
    {"id": "srv-breakfast", "name": "Breakfast", "time": "08:00 AM", "active": True, "archived": False, "order": 1},
    {"id": "srv-lunch", "name": "Lunch", "time": "01:00 PM", "active": True, "archived": False, "order": 2},
    {"id": "srv-snacks", "name": "Evening Snacks", "time": "04:30 PM", "active": True, "archived": False, "order": 3},
    {"id": "srv-dinner", "name": "Dinner", "time": "08:00 PM", "active": True, "archived": False, "order": 4},
]

RECIPE_LIBRARY = [
    {
        "recipe_id": "rec-rice",
        "name": "Steamed Rice",
        "name_hi": "उबले चावल",
        "category": "Grains",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Rice (Raw Sona Masoori)", "grams": 90.0, "cost_per_kg": 65.0, "unit": "g"}
        ],
        "instructions": "Rinse twice, soak 20m, 1:2 water ratio."
    },
    {
        "recipe_id": "rec-dal",
        "name": "Dry dal",
        "name_hi": "पीली अरहर दाल",
        "category": "Lentils",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Dry Toor Dal", "grams": 40.0, "cost_per_kg": 130.0, "unit": "g"}
        ],
        "instructions": "Pressure cook 3 whistles with turmeric and rock salt."
    },
    {
        "recipe_id": "rec-veg",
        "name": "Vegetables, raw",
        "name_hi": "सब्जियां (मिश्रित)",
        "category": "Vegetables",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Mixed Seasonal Vegetables", "grams": 120.0, "cost_per_kg": 40.0, "unit": "g"}
        ],
        "instructions": "Diced 15mm; steam sauté with cumin tempering."
    },
    {
        "recipe_id": "rec-roti",
        "name": "Whole Wheat Tawa Roti",
        "name_hi": "तवा रोटी (गेहूं)",
        "category": "Breads",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Wheat Atta (Whole Grain)", "grams": 60.0, "cost_per_kg": 38.0, "unit": "g"}
        ],
        "instructions": "Knead soft dough, rest 20m, 2 rotis per portion."
    },
    {
        "recipe_id": "rec-paneer",
        "name": "Shahi Paneer Curry",
        "name_hi": "शाही पनीर",
        "category": "Dairy",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Fresh Dairy Paneer", "grams": 55.0, "cost_per_kg": 340.0, "unit": "g"},
            {"name": "Tomato & Cashew Gravy", "grams": 70.0, "cost_per_kg": 95.0, "unit": "g"}
        ],
        "instructions": "Simmer lightly fried paneer cubes in mild tomato-cashew gravy."
    },
    {
        "recipe_id": "rec-makhani",
        "name": "Dal Makhani",
        "name_hi": "दाल मखनी",
        "category": "Lentils",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Black Urad & Rajma", "grams": 45.0, "cost_per_kg": 140.0, "unit": "g"},
            {"name": "Butter & Cream", "grams": 12.0, "cost_per_kg": 420.0, "unit": "g"}
        ],
        "instructions": "Slow simmer for 6 hours with butter and cream finish."
    },
    {
        "recipe_id": "rec-biryani",
        "name": "Vegetable Dum Biryani",
        "name_hi": "वेज दम बिरयानी",
        "category": "Grains",
        "yield_servings": 1,
        "ingredients": [
            {"name": "Basmati Long Grain Rice", "grams": 85.0, "cost_per_kg": 95.0, "unit": "g"},
            {"name": "Biryani Vegetables", "grams": 75.0, "cost_per_kg": 50.0, "unit": "g"}
        ],
        "instructions": "Layer par-boiled basmati rice and saffron-infused spiced vegetables; seal on dum."
    }
]

DEFAULT_MENUS = [
    {
        "id": "menu-rice-dal-veg",
        "name": "Rice, dal & vegetables",
        "category": "Standard Thali",
        "dishes": [
            {
                "id": "dish-rice",
                "name": "Rice",
                "recipe_id": "rec-rice",
                "category": "Grains",
                "portion_grams": 90.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [{"name": "Rice (Raw Sona Masoori)", "grams": 90.0, "cost_per_kg": 65.0}]
            },
            {
                "id": "dish-dal",
                "name": "Dry dal",
                "recipe_id": "rec-dal",
                "category": "Lentils",
                "portion_grams": 40.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [{"name": "Dry Toor Dal", "grams": 40.0, "cost_per_kg": 130.0}]
            },
            {
                "id": "dish-veg",
                "name": "Vegetables, raw",
                "recipe_id": "rec-veg",
                "category": "Vegetables",
                "portion_grams": 120.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [{"name": "Mixed Seasonal Vegetables", "grams": 120.0, "cost_per_kg": 40.0}]
            }
        ]
    },
    {
        "id": "menu-north-indian",
        "name": "North Indian Thali",
        "category": "Special",
        "dishes": [
            {
                "id": "dish-roti",
                "name": "Whole Wheat Tawa Roti",
                "recipe_id": "rec-roti",
                "category": "Breads",
                "portion_grams": 60.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [{"name": "Wheat Atta (Whole Grain)", "grams": 60.0, "cost_per_kg": 38.0}]
            },
            {
                "id": "dish-makhani",
                "name": "Dal Makhani",
                "recipe_id": "rec-makhani",
                "category": "Lentils",
                "portion_grams": 45.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [
                    {"name": "Black Urad & Rajma", "grams": 45.0, "cost_per_kg": 140.0},
                    {"name": "Butter & Cream", "grams": 12.0, "cost_per_kg": 420.0}
                ]
            },
            {
                "id": "dish-paneer",
                "name": "Shahi Paneer Curry",
                "recipe_id": "rec-paneer",
                "category": "Dairy",
                "portion_grams": 55.0,
                "unit": "g",
                "participation_rate": 100.0,
                "is_alternative": False,
                "ingredients": [
                    {"name": "Fresh Dairy Paneer", "grams": 55.0, "cost_per_kg": 340.0},
                    {"name": "Tomato & Cashew Gravy", "grams": 70.0, "cost_per_kg": 95.0}
                ]
            }
        ]
    }
]

def load_storage() -> Dict[str, Any]:
    os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if not data.get("institutions"):
                    data["institutions"] = DEFAULT_INSTITUTIONS
                if not data.get("services"):
                    data["services"] = DEFAULT_SERVICES
                if not data.get("recipes"):
                    data["recipes"] = RECIPE_LIBRARY
                if not data.get("menus"):
                    data["menus"] = DEFAULT_MENUS
                if "plans" not in data:
                    data["plans"] = []
                return data
        except Exception:
            pass
    return {
        "institutions": DEFAULT_INSTITUTIONS,
        "services": DEFAULT_SERVICES,
        "recipes": RECIPE_LIBRARY,
        "menus": DEFAULT_MENUS,
        "plans": [],
    }

def save_storage(data: Dict[str, Any]):
    os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def calculate_authoritative_attendance(
    total_enrolled: int,
    away: int,
    meal_opt_outs: int,
    confirmed_dining: int,
    confirmed_skipping: int,
    additional_diners: int,
    undecided_probability: float,
    buffer_rate: float
) -> Dict[str, Any]:
    A = away + meal_opt_outs
    eligible = max(0, total_enrolled - A)
    undecided = max(0, eligible - confirmed_dining - confirmed_skipping)
    expected_diners = confirmed_dining + (undecided * undecided_probability) + additional_diners
    
    buffer_portions = math.ceil(expected_diners * buffer_rate)
    recommended_meals = math.ceil(expected_diners * (1.0 + buffer_rate))
    
    resolved_responses = confirmed_dining + confirmed_skipping
    response_coverage = (resolved_responses / eligible * 100.0) if eligible > 0 else 0.0
    
    return {
        "eligible": eligible,
        "undecided": undecided,
        "expected_diners": round(expected_diners, 2),
        "expected_diners_rounded": round(expected_diners),
        "buffer_portions": buffer_portions,
        "recommended_meals": recommended_meals,
        "resolved_responses": resolved_responses,
        "response_coverage": round(response_coverage, 4)
    }

def compute_ingredient_requirements(
    dishes: List[Dict[str, Any]],
    recommended_meals: int
) -> List[Dict[str, Any]]:
    raw_map: Dict[str, Dict[str, Any]] = {}

    for dish in dishes:
        participation = dish.get("participation_rate", 100.0) / 100.0
        dish_servings = math.ceil(recommended_meals * participation)
        ingredients = dish.get("ingredients") or []
        
        if not ingredients:
            portion_g = dish.get("portion_grams", 90.0)
            ing_name = dish.get("name", "Main Dish")
            cost_kg = 65.0
            ingredients = [{"name": ing_name, "grams": portion_g, "cost_per_kg": cost_kg}]

        for ing in ingredients:
            name = ing.get("name") or ing.get("item") or dish.get("name", "Ingredient")
            grams = float(ing.get("grams") or ing.get("grams_per_meal") or 90.0)
            cost_per_kg = float(ing.get("cost_per_kg") or 65.0)
            recipe_yield = float(ing.get("recipe_yield") or 1.0)
            required_raw_g = (dish_servings * grams) / recipe_yield
            
            if name not in raw_map:
                raw_map[name] = {
                    "id": name.lower().replace(" ", "-"),
                    "name": name,
                    "per_meal_grams": grams,
                    "total_grams": 0.0,
                    "total_kg": 0.0,
                    "cost_per_kg": cost_per_kg,
                    "estimated_cost_inr": 0.0,
                    "stock_on_hand_kg": None,
                    "net_purchase_kg": None,
                }
            raw_map[name]["total_grams"] += required_raw_g

    results = []
    for ing in raw_map.values():
        total_kg = round(ing["total_grams"] / 1000.0, 2)
        cost = round(total_kg * ing["cost_per_kg"], 2)
        ing["total_kg"] = total_kg
        ing["estimated_cost_inr"] = cost
        ing["net_purchase_kg"] = total_kg
        results.append(ing)

    return results

class AttendanceInputModel(BaseModel):
    totalEnrolled: int = Field(500, ge=0)
    away: int = Field(40, ge=0)
    mealOptOuts: int = Field(20, ge=0)
    confirmedDining: int = Field(280, ge=0)
    confirmedSkipping: int = Field(30, ge=0)
    additionalDiners: int = Field(12, ge=0)
    undecidedProbability: float = Field(0.80, ge=0.0, le=1.0)
    bufferRate: float = Field(0.03, ge=0.0, le=0.5)
    probabilitySource: Optional[str] = "Manual assumption"

class DishModel(BaseModel):
    id: Optional[str] = None
    name: str
    recipe_id: Optional[str] = None
    category: Optional[str] = "Main"
    portion_grams: float = 90.0
    unit: str = "g"
    participation_rate: float = 100.0
    is_alternative: bool = False
    ingredients: Optional[List[Dict[str, Any]]] = None

class ActualsInputModel(BaseModel):
    actual_diners: int = Field(..., ge=0)
    prepared_portions: Optional[int] = None
    served_portions: Optional[int] = None
    unserved_surplus_portions: int = Field(0, ge=0)
    plate_waste_kg: float = Field(0.0, ge=0.0)
    stockout_shortage_portions: int = Field(0, ge=0)
    notes: Optional[str] = None

class SaveMealPlanRequest(BaseModel):
    id: Optional[str] = None
    kitchen: str
    service_date: str
    meal_service: str
    menu_id: Optional[str] = None
    menu_name: str
    attendance: AttendanceInputModel
    dishes: Optional[List[DishModel]] = None
    status: str = "DRAFT"

@router.get("/institutions")
def list_institutions():
    storage = load_storage()
    return storage.get("institutions", DEFAULT_INSTITUTIONS)

@router.get("/services")
def list_services(include_archived: bool = False):
    storage = load_storage()
    services = storage.get("services", DEFAULT_SERVICES)
    if not include_archived:
        services = [s for s in services if not s.get("archived", False)]
    return sorted(services, key=lambda x: x.get("order", 0))

@router.post("/services")
def save_service(service: Dict[str, Any]):
    name = service.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Service name is required")
    storage = load_storage()
    services = storage.get("services", DEFAULT_SERVICES)
    
    sid = service.get("id")
    if not sid:
        sid = f"srv-{len(services) + 1}-{name.lower().replace(' ', '-')}"
        service["id"] = sid
        service["order"] = len(services) + 1
        service["active"] = service.get("active", True)
        service["archived"] = False
        services.append(service)
    else:
        found = False
        for i, s in enumerate(services):
            if s["id"] == sid:
                services[i] = {**s, **service}
                found = True
                break
        if not found:
            services.append(service)

    storage["services"] = services
    save_storage(storage)
    return {"status": "success", "service": service}

@router.get("/recipes")
def list_recipes(q: Optional[str] = None, category: Optional[str] = None):
    storage = load_storage()
    recipes = storage.get("recipes", RECIPE_LIBRARY)
    if q:
        q_lower = q.lower()
        recipes = [r for r in recipes if q_lower in r["name"].lower() or q_lower in r.get("name_hi", "").lower()]
    if category:
        recipes = [r for r in recipes if r.get("category", "").lower() == category.lower()]
    return recipes

@router.post("/recipes")
def create_recipe(recipe: Dict[str, Any]):
    name = recipe.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Recipe name is required")
    ingredients = recipe.get("ingredients") or []
    if not ingredients:
        raise HTTPException(status_code=400, detail="At least one ingredient is required")
    
    storage = load_storage()
    recipes = storage.get("recipes", RECIPE_LIBRARY)
    rid = recipe.get("recipe_id") or f"rec-{len(recipes) + 1}-{name.lower().replace(' ', '-')[:20]}"
    recipe["recipe_id"] = rid
    recipe["yield_servings"] = float(recipe.get("yield_servings") or 1.0)
    
    recipes.append(recipe)
    storage["recipes"] = recipes
    save_storage(storage)
    return {"status": "created", "recipe": recipe}

@router.get("/menus")
def list_menus():
    storage = load_storage()
    return storage.get("menus", DEFAULT_MENUS)

@router.post("/menus")
def save_menu(menu: Dict[str, Any]):
    name = menu.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Menu name is required")
    storage = load_storage()
    menus = storage.get("menus", DEFAULT_MENUS)
    mid = menu.get("id") or f"menu-{len(menus) + 1}-{name.lower().replace(' ', '-')[:20]}"
    menu["id"] = mid
    
    found = False
    for i, m in enumerate(menus):
        if m["id"] == mid:
            menus[i] = {**m, **menu}
            found = True
            break
    if not found:
        menus.append(menu)
        
    storage["menus"] = menus
    save_storage(storage)
    return {"status": "success", "menu": menu}

@router.get("/plans")
def get_meal_plans(
    kitchen: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
    service: Optional[str] = Query(None),
):
    storage = load_storage()
    plans = storage.get("plans", [])
    if kitchen:
        plans = [p for p in plans if p.get("kitchen") == kitchen]
    if date:
        plans = [p for p in plans if p.get("service_date") == date]
    if service:
        plans = [p for p in plans if p.get("meal_service") == service]
    return sorted(plans, key=lambda x: x.get("updated_at", ""), reverse=True)

@router.get("/plans/{plan_id}")
def get_plan_by_id(plan_id: str):
    storage = load_storage()
    plans = storage.get("plans", [])
    target = next((p for p in plans if p.get("id") == plan_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Plan not found")
    return target

@router.post("/plans")
def save_meal_plan(req: SaveMealPlanRequest):
    att = req.attendance
    A = att.away + att.mealOptOuts
    if A > att.totalEnrolled:
        raise HTTPException(status_code=400, detail="Unavailable count (away + opt-outs) cannot exceed total enrolled population.")
    
    E = att.totalEnrolled - A
    if (att.confirmedDining + att.confirmedSkipping) > E:
        raise HTTPException(status_code=400, detail="Confirmed responses (dining + skipping) cannot exceed eligible population.")

    calc_res = calculate_authoritative_attendance(
        total_enrolled=att.totalEnrolled,
        away=att.away,
        meal_opt_outs=att.mealOptOuts,
        confirmed_dining=att.confirmedDining,
        confirmed_skipping=att.confirmedSkipping,
        additional_diners=att.additionalDiners,
        undecided_probability=att.undecidedProbability,
        buffer_rate=att.bufferRate
    )

    dishes_list = [d.dict() for d in req.dishes] if req.dishes else DEFAULT_MENUS[0]["dishes"]
    ingredients_list = compute_ingredient_requirements(dishes_list, calc_res["recommended_meals"])

    storage = load_storage()
    plans = storage.get("plans", [])

    existing_plan = None
    existing_idx = None
    for idx, p in enumerate(plans):
        if (req.id and p.get("id") == req.id) or (
            p.get("kitchen") == req.kitchen and
            p.get("service_date") == req.service_date and
            p.get("meal_service") == req.meal_service
        ):
            existing_plan = p
            existing_idx = idx
            break

    revision = 1
    plan_id = req.id
    if existing_plan:
        revision = existing_plan.get("revision", 1) + 1
        plan_id = existing_plan.get("id")
    else:
        clean_k = req.kitchen.lower().replace(" ", "-")[:12]
        clean_m = req.meal_service.lower()[:3]
        clean_d = req.service_date.lower().replace(" ", "-")[:10]
        plan_id = f"plan-{clean_k}-{clean_d}-{clean_m}"

    now_iso = datetime.datetime.utcnow().isoformat()
    plan_record = {
        "id": plan_id,
        "kitchen": req.kitchen,
        "service_date": req.service_date,
        "meal_service": req.meal_service,
        "menu_id": req.menu_id or "menu-rice-dal-veg",
        "menu_name": req.menu_name,
        "attendance": att.dict(),
        "dishes": dishes_list,
        "preparation_result": calc_res,
        "ingredients": ingredients_list,
        "revision": revision,
        "status": req.status,
        "created_at": existing_plan.get("created_at", now_iso) if existing_plan else now_iso,
        "updated_at": now_iso,
        "actuals": existing_plan.get("actuals") if existing_plan else None
    }

    if existing_idx is not None:
        plans[existing_idx] = plan_record
    else:
        plans.insert(0, plan_record)

    storage["plans"] = plans
    save_storage(storage)

    return {
        "status": "saved",
        "plan_id": plan_id,
        "revision": revision,
        "plan": plan_record
    }

@router.post("/plans/{plan_id}/actuals")
def record_plan_actuals(plan_id: str, actuals: ActualsInputModel):
    storage = load_storage()
    plans = storage.get("plans", [])
    target = next((p for p in plans if p.get("id") == plan_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Plan not found")

    planned_diners = target["preparation_result"]["expected_diners_rounded"]
    planned_meals = target["preparation_result"]["recommended_meals"]
    actual_diners = actuals.actual_diners
    
    variance_diners = actual_diners - planned_diners
    variance_meals = actual_diners - planned_meals
    actual_surplus = actuals.unserved_surplus_portions
    plate_waste = actuals.plate_waste_kg

    actuals_record = {
        **actuals.dict(),
        "recorded_at": datetime.datetime.utcnow().isoformat(),
        "comparison": {
            "planned_diners": planned_diners,
            "actual_diners": actual_diners,
            "variance_diners": variance_diners,
            "planned_meals": planned_meals,
            "prepared_portions": actuals.prepared_portions or planned_meals,
            "unserved_surplus_portions": actual_surplus,
            "plate_waste_kg": plate_waste,
            "stockout_shortage_portions": actuals.stockout_shortage_portions,
            "efficiency_percentage": round((actual_diners / max(1, planned_meals)) * 100, 2)
        }
    }

    target["actuals"] = actuals_record
    target["status"] = "COMPLETED"
    target["updated_at"] = datetime.datetime.utcnow().isoformat()

    save_storage(storage)
    return {
        "status": "recorded",
        "plan_id": plan_id,
        "actuals": actuals_record,
        "plan": target
    }

@router.get("/plans/{plan_id}/sheet")
def get_preparation_sheet(plan_id: str):
    storage = load_storage()
    plans = storage.get("plans", [])
    target = next((p for p in plans if p.get("id") == plan_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Plan not found")

    institutions = storage.get("institutions", DEFAULT_INSTITUTIONS)
    inst = next((i for i in institutions if i["name"] == target["kitchen"]), None)
    capacity = inst.get("capacity_meals", 500) if inst else 500
    
    recommended = target["preparation_result"]["recommended_meals"]
    capacity_shortfall = max(0, recommended - capacity) if recommended > capacity else 0

    return {
        "kitchen": target["kitchen"],
        "service_date": target["service_date"],
        "meal_service": target["meal_service"],
        "menu_name": target["menu_name"],
        "revision": target.get("revision", 1),
        "status": target.get("status", "DRAFT"),
        "expected_diners": target["preparation_result"]["expected_diners_rounded"],
        "recommended_meals": recommended,
        "buffer_portions": target["preparation_result"]["buffer_portions"],
        "dishes": target.get("dishes", []),
        "ingredients": target.get("ingredients", []),
        "capacity_meals": capacity,
        "capacity_shortfall": capacity_shortfall,
        "is_capacity_exceeded": capacity_shortfall > 0,
        "updated_at": target.get("updated_at")
    }


class ProcurementCalculateRequest(BaseModel):
    menu_key: str = "north-indian-banquet"
    headcount: int = 600
    buffer_percentage: float = 5.0


@router.post("/calculate-procurement")
def calculate_procurement_endpoint(req: ProcurementCalculateRequest):
    from backend.app.prediction.recipe_planner import RecipePlannerEngine
    return RecipePlannerEngine.calculate_plan(
        menu_key=req.menu_key,
        headcount=req.headcount,
        buffer_pct=req.buffer_percentage
    )

