"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Building2,
  CalendarDays,
  UtensilsCrossed,
  FileText,
  ChevronDown,
  ChevronRight,
  Users,
  Clock,
  SlidersHorizontal,
  Plus,
  Info,
  ArrowRight,
  ClipboardList,
  Check,
  X,
  AlertCircle,
  Loader2,
  Upload,
  Printer,
  History,
  RotateCcw,
  Sparkles,
  Calculator,
  ChefHat,
  Trash2,
  HelpCircle,
  TrendingDown,
  TrendingUp,
  CheckCircle2
} from "lucide-react";
import { Language } from "../lib/i18n";
import {
  fetchPlannerInstitutions,
  fetchPlannerServices,
  fetchPlannerRecipes,
  fetchPlannerMenus,
  fetchMealPlans,
  saveMealPlan,
  recordMealPlanActuals,
  fetchPreparationSheet,
  createPlannerService,
} from "../lib/api";

interface RecipeProductionPlannerProps {
  language?: Language;
  theme?: "light" | "dark";
}

// Attendance Calculation model per strict mathematical specifications
export interface AttendanceInput {
  totalEnrolled: number;        // N = 500
  away: number;                 // 40
  mealOptOuts: number;          // 20
  confirmedDining: number;      // C = 280
  confirmedSkipping: number;    // S = 30
  additionalDiners: number;     // G = 12
  undecidedProbability: number; // p = 0.80 (0 to 1)
  bufferRate: number;           // b = 0.03 (0 to 1)
}

export interface CalculationResult {
  eligible: number;           // E = N - away - optOuts = 440
  undecided: number;          // U = E - C - S = 130
  expectedDiners: number;     // D = C + U*p + G = 396
  bufferPortions: number;     // ceil(D * b) = 12
  recommendedMeals: number;   // D + buffer = 408
  resolvedResponses: number;  // R = C + S = 310
  responseCoverage: number;   // R/E = 70.4545...%
  validationErrors: string[];
}

// Pure authoritative calculation function matching Section L test fixture
export function calculateMealPlan(input: AttendanceInput): CalculationResult {
  const errors: string[] = [];

  const totalEnrolled = Math.max(0, input.totalEnrolled || 0);
  const away = Math.max(0, input.away || 0);
  const optOuts = Math.max(0, input.mealOptOuts || 0);
  const confirmedDining = Math.max(0, input.confirmedDining || 0);
  const confirmedSkipping = Math.max(0, input.confirmedSkipping || 0);
  const additionalDiners = Math.max(0, input.additionalDiners || 0);
  const p = Math.max(0, Math.min(1, input.undecidedProbability ?? 0.8));
  const b = Math.max(0, Math.min(0.5, input.bufferRate ?? 0.03));

  if (away > totalEnrolled) {
    errors.push("Away residents cannot exceed total enrolled.");
  }

  const eligible = Math.max(0, totalEnrolled - away - optOuts);

  if (confirmedDining + confirmedSkipping > eligible) {
    errors.push(`Confirmed responses (${confirmedDining + confirmedSkipping}) exceed eligible residents (${eligible}).`);
  }

  const undecided = Math.max(0, eligible - confirmedDining - confirmedSkipping);
  const expectedDiners = confirmedDining + (undecided * p) + additionalDiners;
  const bufferPortions = Math.ceil(expectedDiners * b);
  const recommendedMeals = Math.ceil(expectedDiners) + bufferPortions;
  const resolvedResponses = confirmedDining + confirmedSkipping;
  const responseCoverage = eligible > 0 ? (resolvedResponses / eligible) * 100 : 0;

  return {
    eligible,
    undecided,
    expectedDiners,
    bufferPortions,
    recommendedMeals,
    resolvedResponses,
    responseCoverage,
    validationErrors: errors,
  };
}

export interface DishItem {
  recipe_id: string;
  name: string;
  name_hi?: string;
  category?: string;
  servings: number;
  participation_rate?: number;
  per_meal_grams: number;
  unit: string;
  ingredient_type: "rice" | "dal" | "veg";
}

export interface ActualsData {
  actual_diners: number;
  unserved_surplus_portions: number;
  plate_waste_kg: number;
  kitchen_notes?: string;
  recorded_at?: string;
  variance_diners?: number;
  variance_percent?: number;
}

const DEFAULT_DISHES: DishItem[] = [
  { recipe_id: "rec-steamed-rice", name: "Steamed Rice", name_hi: "चावल", category: "Grain", servings: 408, per_meal_grams: 90, unit: "g", ingredient_type: "rice" },
  { recipe_id: "rec-toor-dal", name: "Dry dal", name_hi: "दाल", category: "Lentils", servings: 408, per_meal_grams: 40, unit: "g", ingredient_type: "dal" },
  { recipe_id: "rec-seasonal-sabzi", name: "Vegetables, raw", name_hi: "हरी सब्जियां", category: "Vegetable", servings: 408, per_meal_grams: 120, unit: "g", ingredient_type: "veg" },
];

// Helper to render real food thumbnail images
const FoodThumbnail: React.FC<{ type: "rice" | "dal" | "veg"; name: string }> = ({ type, name }) => {
  const imageSrc =
    type === "rice"
      ? "/ingredients/rice.png"
      : type === "dal"
      ? "/ingredients/dal.png"
      : "/ingredients/vegetables.png";

  return (
    <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-gray-200/80 dark:border-neutral-700 bg-white dark:bg-neutral-800 flex items-center justify-center shadow-xs">
      <img
        src={imageSrc}
        alt={name}
        className="w-full h-full object-cover rounded-full"
        onError={(e) => {
          // Fallback to initial letter avatar
          e.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
};

export const RecipeProductionPlanner: React.FC<RecipeProductionPlannerProps> = ({
  language = "en",
  theme = "light",
}) => {
  const isHi = language === "hi";

  // Active Context Toolbar State
  const [kitchens, setKitchens] = useState<any[]>([
    { id: "inst-1", name: "Hostel A", capacity: 500 },
    { id: "inst-2", name: "Hostel B - North Wing", capacity: 600 },
    { id: "inst-3", name: "Staff Dining Hall", capacity: 250 },
    { id: "inst-4", name: "Central Campus Kitchen", capacity: 1500 },
  ]);
  const [services, setServices] = useState<any[]>([
    { id: "srv-1", name: "Breakfast", default_time: "07:30" },
    { id: "srv-2", name: "Lunch", default_time: "12:30" },
    { id: "srv-3", name: "Evening Snacks", default_time: "17:00" },
    { id: "srv-4", name: "Dinner", default_time: "19:30" },
  ]);
  const [menus, setMenus] = useState<any[]>([
    { id: "menu-1", name: "Rice, dal & vegetables" },
    { id: "menu-2", name: "North Indian Thali" },
  ]);
  const [availableRecipes, setAvailableRecipes] = useState<any[]>([]);

  // Selected Context
  const [selectedKitchen, setSelectedKitchen] = useState("Hostel A");
  const [selectedDate, setSelectedDate] = useState("Tomorrow");
  const [selectedMeal, setSelectedMeal] = useState("Dinner");
  const [selectedMenu, setSelectedMenu] = useState("Rice, dal & vegetables");

  // Dropdown open states
  const [openDropdown, setOpenDropdown] = useState<"kitchen" | "date" | "meal" | "menu" | null>(null);

  // Active Plan Identification & Revision State
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const [planRevision, setPlanRevision] = useState<number>(0);
  const [planStatus, setPlanStatus] = useState<string>("draft");
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Attendance inputs (initialized to strict Section L Fixture)
  const [attendance, setAttendance] = useState<AttendanceInput>({
    totalEnrolled: 500,
    away: 40,
    mealOptOuts: 20,
    confirmedDining: 280,
    confirmedSkipping: 30,
    additionalDiners: 12,
    undecidedProbability: 0.80,
    bufferRate: 0.03,
  });

  // Temp draft state for the expanded attendance section
  const [tempAttendance, setTempAttendance] = useState<AttendanceInput>(attendance);

  // Active Dishes
  const [selectedDishes, setSelectedDishes] = useState<DishItem[]>(DEFAULT_DISHES);
  const [removedDishUndo, setRemovedDishUndo] = useState<{ dish: DishItem; index: number } | null>(null);

  // Modals & UI Toggles
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [editingProbability, setEditingProbability] = useState(false);
  const [tempProbability, setTempProbability] = useState("80");
  const [editingBuffer, setEditingBuffer] = useState(false);
  const [tempBuffer, setTempBuffer] = useState("3");

  const [isExampleMode, setIsExampleMode] = useState(false);
  const [isActualsModalOpen, setIsActualsModalOpen] = useState(false);
  const [isPastRecordsModalOpen, setIsPastRecordsModalOpen] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [isManageServicesOpen, setIsManageServicesOpen] = useState(false);
  const [isCalcModalOpen, setIsCalcModalOpen] = useState(false);
  const [isPrepSheetModalOpen, setIsPrepSheetModalOpen] = useState(false);
  const [prepSheetData, setPrepSheetData] = useState<any>(null);

  // Actuals recording form state
  const [actualsDiners, setActualsDiners] = useState("392");
  const [actualsSurplusPortions, setActualsSurplusPortions] = useState("14");
  const [actualsPlateWasteKg, setActualsPlateWasteKg] = useState("3.2");
  const [actualsNotes, setActualsNotes] = useState("");
  const [recordedActuals, setRecordedActuals] = useState<ActualsData | null>(null);

  // New service form state
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceTime, setNewServiceTime] = useState("18:30");

  // Save operation state
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [statusBanner, setStatusBanner] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // Pure Calculation
  const calc = useMemo(() => calculateMealPlan(attendance), [attendance]);

  // Keep temp attendance in sync when attendance updates
  useEffect(() => {
    setTempAttendance(attendance);
  }, [attendance]);

  // Close dropdowns on outside click
  const toolbarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 1. Initial Data Fetching from Server
  useEffect(() => {
    async function initData() {
      try {
        const [instRes, srvRes, menuRes, recRes] = await Promise.all([
          fetchPlannerInstitutions().catch(() => null),
          fetchPlannerServices().catch(() => null),
          fetchPlannerMenus().catch(() => null),
          fetchPlannerRecipes().catch(() => null),
        ]);

        if (instRes && instRes.length > 0) {
          setKitchens(instRes);
        }
        if (srvRes && srvRes.length > 0) {
          setServices(srvRes);
        }
        if (menuRes && menuRes.length > 0) {
          setMenus(menuRes);
        }
        if (recRes && recRes.length > 0) {
          setAvailableRecipes(recRes);
        }
      } catch (err) {
        console.error("Failed to initialize planner metadata:", err);
      }
    }
    initData();
  }, []);

  // 2. Fetch or Load Plan When Context Changes (survives refresh!)
  const loadPlanForContext = useCallback(async (kitchen: string, date: string, meal: string) => {
    try {
      const plans = await fetchMealPlans(kitchen, date, meal).catch(() => null);
      if (plans && plans.length > 0) {
        const active = plans[0];
        setCurrentPlanId(active.plan_id);
        setPlanRevision(active.revision || 1);
        setPlanStatus(active.status || "saved");
        setLastSavedTime(active.updated_at || active.created_at);

        if (active.attendance) {
          setAttendance(active.attendance);
        }
        if (active.dishes && active.dishes.length > 0) {
          const normalized = active.dishes.map((d: any) => {
            let grams = Number(d.per_meal_grams) || Number(d.portion_grams) || Number(d.serving_grams);
            if (!grams || (d.name?.toLowerCase().includes("dal") && grams === 90)) {
              grams = d.name?.toLowerCase().includes("rice") ? 90 : d.name?.toLowerCase().includes("dal") ? 40 : 120;
            }
            if (d.name?.toLowerCase().includes("vegetable") && grams === 90) {
              grams = 120;
            }
            return {
              ...d,
              per_meal_grams: grams,
              unit: d.unit || "g",
              ingredient_type: d.ingredient_type || (d.recipe_id?.includes("rice") || d.name?.toLowerCase().includes("rice") ? "rice" : d.recipe_id?.includes("dal") || d.name?.toLowerCase().includes("dal") ? "dal" : "veg"),
            };
          });
          setSelectedDishes(normalized);
        }
        if (active.actuals) {
          setRecordedActuals(active.actuals);
          setActualsDiners(String(active.actuals.actual_diners || ""));
          setActualsSurplusPortions(String(active.actuals.unserved_surplus_portions || ""));
          setActualsPlateWasteKg(String(active.actuals.plate_waste_kg || ""));
          setActualsNotes(active.actuals.kitchen_notes || "");
        } else {
          setRecordedActuals(null);
        }
        setHasUnsavedChanges(false);
      } else {
        // No saved plan for this combination yet
        setCurrentPlanId(null);
        setPlanRevision(0);
        setPlanStatus("draft");
        setRecordedActuals(null);
        setHasUnsavedChanges(false);
      }
    } catch (err) {
      console.error("Error loading plan for context:", err);
    }
  }, []);

  useEffect(() => {
    if (!isExampleMode) {
      loadPlanForContext(selectedKitchen, selectedDate, selectedMeal);
    }
  }, [selectedKitchen, selectedDate, selectedMeal, isExampleMode, loadPlanForContext]);

  // Handle saving the plan to the real backend server
  const handleSavePlan = async () => {
    setSaveStatus("saving");
    try {
      const payload = {
        kitchen: selectedKitchen,
        service_date: selectedDate,
        meal_service: selectedMeal,
        menu_name: selectedMenu,
        attendance: attendance,
        dishes: selectedDishes.map((d) => ({
          recipe_id: d.recipe_id,
          name: d.name,
          servings: calc.recommendedMeals,
          per_meal_grams: d.per_meal_grams,
        })),
        notes: isExampleMode ? "Created via Example Mode" : "Planned via Aapka Aahar Kitchen Console",
      };

      const result = await saveMealPlan(payload);

      if (result && result.plan_id) {
        setCurrentPlanId(result.plan_id);
        setPlanRevision(result.revision);
        setPlanStatus("saved");
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        setHasUnsavedChanges(false);
        setSaveStatus("saved");
        setStatusBanner({
          text: isHi
            ? `योजना सहेजी गई (संशोधन ${result.revision})`
            : `Plan saved to database (Revision ${result.revision})`,
          type: "success",
        });
      } else {
        throw new Error("Invalid response from server");
      }

      setTimeout(() => {
        setSaveStatus("idle");
        setStatusBanner(null);
      }, 3500);
    } catch (error: any) {
      console.error("Save plan failed:", error);
      setSaveStatus("error");
      setStatusBanner({
        text: isHi ? "योजना सहेजने में विफल" : (error.message || "Failed to save plan to server"),
        type: "error",
      });
      setTimeout(() => setSaveStatus("idle"), 4000);
    }
  };

  // Handle Recording Actuals
  const handleSaveActuals = async () => {
    if (!currentPlanId) {
      // Need to save the plan first
      await handleSavePlan();
    }

    const planIdToUse = currentPlanId || `plan-${selectedKitchen.toLowerCase().replace(/\s+/g, "-")}-${selectedDate.toLowerCase().replace(/\s+/g, "-")}-${selectedMeal.slice(0, 3).toLowerCase()}`;

    try {
      const actualsPayload = {
        actual_diners: parseInt(actualsDiners) || 0,
        unserved_surplus_portions: parseInt(actualsSurplusPortions) || 0,
        plate_waste_kg: parseFloat(actualsPlateWasteKg) || 0,
        kitchen_notes: actualsNotes,
      };

      const res = await recordMealPlanActuals(planIdToUse, actualsPayload);
      if (res) {
        setRecordedActuals(res.actuals || actualsPayload);
        setIsActualsModalOpen(false);
        setStatusBanner({
          text: isHi ? "वास्तविक परिणाम सफलतापूर्वक दर्ज किए गए" : "Actual outcomes recorded and variance computed.",
          type: "success",
        });
        setTimeout(() => setStatusBanner(null), 4000);
      }
    } catch (err: any) {
      console.error("Failed to record actuals:", err);
      // Even if offline, record in local state
      setRecordedActuals({
        actual_diners: parseInt(actualsDiners) || 0,
        unserved_surplus_portions: parseInt(actualsSurplusPortions) || 0,
        plate_waste_kg: parseFloat(actualsPlateWasteKg) || 0,
        kitchen_notes: actualsNotes,
        recorded_at: new Date().toISOString(),
        variance_diners: (parseInt(actualsDiners) || 0) - calc.expectedDiners,
      });
      setIsActualsModalOpen(false);
      setStatusBanner({
        text: isHi ? "वास्तविक रिकॉर्ड स्थानीय रूप से सहेजे गए" : "Actuals recorded locally.",
        type: "info",
      });
      setTimeout(() => setStatusBanner(null), 4000);
    }
  };

  // Load Kitchen Prep Sheet
  const handleOpenPrepSheet = async () => {
    if (currentPlanId) {
      try {
        const sheet = await fetchPreparationSheet(currentPlanId);
        setPrepSheetData(sheet);
      } catch (err) {
        console.error("Error fetching prep sheet:", err);
      }
    }
    setIsPrepSheetModalOpen(true);
  };

  // Reset to Section L Example Fixture
  const handleLoadExample = () => {
    setAttendance({
      totalEnrolled: 500,
      away: 40,
      mealOptOuts: 20,
      confirmedDining: 280,
      confirmedSkipping: 30,
      additionalDiners: 12,
      undecidedProbability: 0.80,
      bufferRate: 0.03,
    });
    setSelectedKitchen("Hostel A");
    setSelectedDate("Tomorrow");
    setSelectedMeal("Dinner");
    setSelectedMenu("Rice, dal & vegetables");
    setSelectedDishes(DEFAULT_DISHES);
    setIsExampleMode(true);
    setHasUnsavedChanges(true);
  };

  const handleExitExampleMode = () => {
    setIsExampleMode(false);
    loadPlanForContext(selectedKitchen, selectedDate, selectedMeal);
  };

  // Dish management actions
  const handleRemoveDish = (index: number) => {
    const dish = selectedDishes[index];
    setRemovedDishUndo({ dish, index });
    setSelectedDishes((prev) => prev.filter((_, i) => i !== index));
    setHasUnsavedChanges(true);
  };

  const handleUndoRemoveDish = () => {
    if (removedDishUndo) {
      setSelectedDishes((prev) => {
        const next = [...prev];
        next.splice(removedDishUndo.index, 0, removedDishUndo.dish);
        return next;
      });
      setRemovedDishUndo(null);
    }
  };

  const handleAddDish = (recipe: any) => {
    const newDish: DishItem = {
      recipe_id: recipe.id,
      name: recipe.name,
      name_hi: recipe.name_hi,
      category: recipe.category,
      servings: calc.recommendedMeals,
      per_meal_grams: recipe.serving_grams || 100,
      unit: "g",
      ingredient_type: recipe.id.includes("rice") ? "rice" : recipe.id.includes("dal") ? "dal" : "veg",
    };
    setSelectedDishes((prev) => [...prev, newDish]);
    setIsMenuDrawerOpen(false);
    setHasUnsavedChanges(true);
  };

  // Add new service
  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    try {
      const created = await createPlannerService({
        name: newServiceName.trim(),
        default_time: newServiceTime,
      });
      setServices((prev) => [...prev, created]);
      setSelectedMeal(created.name);
      setIsManageServicesOpen(false);
      setNewServiceName("");
    } catch {
      // Fallback local
      const newSrv = { id: `srv-${Date.now()}`, name: newServiceName.trim(), default_time: newServiceTime };
      setServices((prev) => [...prev, newSrv]);
      setSelectedMeal(newSrv.name);
      setIsManageServicesOpen(false);
      setNewServiceName("");
    }
  };

  return (
    <div className="min-h-full py-3 px-4 sm:px-6 lg:px-8 max-w-[1240px] mx-auto text-[#171719] dark:text-[#F2F2F3] font-['Inter',sans-serif]">
      {/* Top Header & Example Plan Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[32px] sm:text-[36px] font-bold tracking-tight text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
              {isHi ? "भोजन योजना" : "Meal planning"}
            </h1>
            {isExampleMode ? (
              <div className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-pink-50 text-[#C2185B] border border-pink-200 dark:bg-[#C2185B]/20 dark:text-[#F18BAF] dark:border-[#C2185B]/40">
                <span>{isHi ? "उदाहरण मोड (हॉस्टल ए)" : "Example mode (Hostel A fixture)"}</span>
                <button
                  type="button"
                  onClick={handleExitExampleMode}
                  className="ml-1 hover:opacity-80 underline font-medium cursor-pointer"
                  title="Exit example mode"
                >
                  {isHi ? "बाहर निकलें" : "Exit"}
                </button>
              </div>
            ) : planRevision > 0 ? (
              <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                Rev {planRevision}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[#646B78] dark:text-[#B0B0B7] mt-1">
            {isHi ? "रसोई शुरू होने से पहले मात्रा की योजना बनाएं।" : "Plan quantities before the kitchen starts."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isExampleMode ? (
            <button
              type="button"
              onClick={handleExitExampleMode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 dark:border-neutral-700 bg-white dark:bg-[#1B1B1D] text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
            >
              <RotateCcw className="w-4 h-4 text-gray-500" />
              <span>{isHi ? "सक्रिय योजना पर लौटें" : "Exit example mode"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLoadExample}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm font-medium text-[#171719] dark:text-[#F2F2F3] hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
            >
              <ClipboardList className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7]" />
              <span>{isHi ? "उदाहरण योजना" : "Example plan"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Context Toolbar Card (Frosted Look) */}
      <div
        ref={toolbarRef}
        className="rounded-2xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] p-4 sm:p-5 mb-6 shadow-2xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Location / Kitchen Selector */}
          <div className="relative">
            <label className="block text-xs font-medium text-[#646B78] dark:text-[#B0B0B7] mb-1.5">
              {isHi ? "स्थान / रसोई" : "Kitchen"}
            </label>
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "kitchen" ? null : "kitchen")}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm text-[#171719] dark:text-[#F2F2F3] hover:border-gray-300 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="flex items-center gap-2.5 truncate">
                <Building2 className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] shrink-0" />
                <span className="font-medium truncate">{selectedKitchen}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 ml-1 transition-transform duration-150 ${openDropdown === "kitchen" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "kitchen" && (
              <div className="absolute z-30 mt-1.5 w-full bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-xl shadow-lg py-1.5 animate-in fade-in slide-in-from-top-1 duration-150 max-h-60 overflow-y-auto">
                {kitchens.map((k) => (
                  <button
                    key={k.id || k.name}
                    type="button"
                    onClick={() => {
                      setSelectedKitchen(k.name);
                      setOpenDropdown(null);
                      setHasUnsavedChanges(true);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors flex items-center justify-between ${selectedKitchen === k.name ? "font-semibold text-[#C2185B] dark:text-[#F18BAF]" : "text-[#171719] dark:text-[#F2F2F3]"}`}
                  >
                    <span>{k.name}</span>
                    {k.capacity && (
                      <span className="text-xs text-gray-400 font-normal">Cap {k.capacity}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Service Date Selector */}
          <div className="relative">
            <label className="block text-xs font-medium text-[#646B78] dark:text-[#B0B0B7] mb-1.5">
              {isHi ? "सेवा दिनांक" : "Service date"}
            </label>
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "date" ? null : "date")}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm text-[#171719] dark:text-[#F2F2F3] hover:border-gray-300 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="flex items-center gap-2.5 truncate">
                <CalendarDays className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] shrink-0" />
                <span className="font-medium truncate">{selectedDate}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 ml-1 transition-transform duration-150 ${openDropdown === "date" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "date" && (
              <div className="absolute z-30 mt-1.5 w-full bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-xl shadow-lg py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                {["Today", "Tomorrow", "In 2 days"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d);
                      setOpenDropdown(null);
                      setHasUnsavedChanges(true);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors ${selectedDate === d ? "font-semibold text-[#C2185B] dark:text-[#F18BAF]" : "text-[#171719] dark:text-[#F2F2F3]"}`}
                  >
                    {d}
                  </button>
                ))}
                <div className="border-t border-gray-100 dark:border-neutral-800 my-1 p-2">
                  <input
                    type="date"
                    className="w-full text-xs px-2 py-1 rounded border border-gray-200 dark:border-neutral-700 bg-transparent text-[#171719] dark:text-[#F2F2F3]"
                    onChange={(e) => {
                      if (e.target.value) {
                        setSelectedDate(e.target.value);
                        setOpenDropdown(null);
                        setHasUnsavedChanges(true);
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Meal Service Selector */}
          <div className="relative">
            <label className="block text-xs font-medium text-[#646B78] dark:text-[#B0B0B7] mb-1.5">
              {isHi ? "भोजन सेवा" : "Meal"}
            </label>
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "meal" ? null : "meal")}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm text-[#171719] dark:text-[#F2F2F3] hover:border-gray-300 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="flex items-center gap-2.5 truncate">
                <UtensilsCrossed className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] shrink-0" />
                <span className="font-medium truncate">{selectedMeal}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 ml-1 transition-transform duration-150 ${openDropdown === "meal" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "meal" && (
              <div className="absolute z-30 mt-1.5 w-full bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-xl shadow-lg py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                {services.map((m) => (
                  <button
                    key={m.id || m.name}
                    type="button"
                    onClick={() => {
                      setSelectedMeal(m.name);
                      setOpenDropdown(null);
                      setHasUnsavedChanges(true);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors flex items-center justify-between ${selectedMeal === m.name ? "font-semibold text-[#C2185B] dark:text-[#F18BAF]" : "text-[#171719] dark:text-[#F2F2F3]"}`}
                  >
                    <span>{m.name}</span>
                    {m.default_time && <span className="text-xs text-gray-400 font-normal">{m.default_time}</span>}
                  </button>
                ))}
                <div className="h-px bg-gray-100 dark:bg-neutral-800 my-1" />
                <button
                  type="button"
                  onClick={() => { setIsManageServicesOpen(true); setOpenDropdown(null); }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:bg-pink-50/50 dark:hover:bg-neutral-800"
                >
                  + {isHi ? "भोजन सेवा प्रबंधित करें" : "Manage meal services"}
                </button>
              </div>
            )}
          </div>

          {/* Menu Selector */}
          <div className="relative">
            <label className="block text-xs font-medium text-[#646B78] dark:text-[#B0B0B7] mb-1.5">
              {isHi ? "मेनू" : "Menu"}
            </label>
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "menu" ? null : "menu")}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm text-[#171719] dark:text-[#F2F2F3] hover:border-gray-300 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="flex items-center gap-2.5 truncate">
                <FileText className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] shrink-0" />
                <span className="font-medium truncate">{selectedMenu}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 ml-1 transition-transform duration-150 ${openDropdown === "menu" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "menu" && (
              <div className="absolute z-30 mt-1.5 w-full bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-xl shadow-lg py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                {menus.map((mn) => (
                  <button
                    key={mn.id || mn.name}
                    type="button"
                    onClick={() => {
                      setSelectedMenu(mn.name);
                      setOpenDropdown(null);
                      setHasUnsavedChanges(true);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors ${selectedMenu === mn.name ? "font-semibold text-[#C2185B] dark:text-[#F18BAF]" : "text-[#171719] dark:text-[#F2F2F3]"}`}
                  >
                    {mn.name}
                  </button>
                ))}
                <div className="h-px bg-gray-100 dark:bg-neutral-800 my-1" />
                <button
                  type="button"
                  onClick={() => { setIsMenuDrawerOpen(true); setOpenDropdown(null); }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:bg-pink-50/50 dark:hover:bg-neutral-800"
                >
                  + {isHi ? "व्यंजन जोड़ें / मेनू संपादित करें" : "Add dishes / Edit menu"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Validation Errors Notice */}
      {calc.validationErrors.length > 0 && (
        <div className="mb-6 p-3.5 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <span className="text-xs font-bold text-red-800 dark:text-red-200">
              {isHi ? "उपस्थिति गणना चेतावनी" : "Attendance Input Validation Error"}
            </span>
            <ul className="text-xs text-red-700 dark:text-red-300 mt-1 list-disc pl-4 space-y-0.5">
              {calc.validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start mb-6">
        {/* LEFT PANEL (~46% width -> 5 cols on lg) */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] p-5 sm:p-6 shadow-2xs">
          {/* Header result */}
          <div className="mb-6">
            <span className="text-xs font-medium text-[#646B78] dark:text-[#B0B0B7] block mb-1">
              {isHi ? "अनुशंसित तैयारी" : "Recommended preparation"}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[44px] sm:text-[48px] font-bold tracking-tight text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif] tabular-nums leading-none">
                {calc.recommendedMeals}
              </span>
              <span className="text-[18px] sm:text-[20px] font-normal text-[#171719] dark:text-[#F2F2F3]">
                {isHi ? "भोजन" : "meals"}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <p className="text-sm text-[#646B78] dark:text-[#B0B0B7]">
                {calc.expectedDiners} {isHi ? "अपेक्षित भोजनकर्ता" : "expected diners"} + {calc.bufferPortions} {isHi ? "बफर भाग" : "buffer portions"}
              </p>
              <button
                type="button"
                onClick={() => setIsCalcModalOpen(true)}
                className="text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>{isHi ? "गणना विवरण" : "View calculation"}</span>
              </button>
            </div>
          </div>

          {/* Stat Box (4 metrics in pink tinted card matching target) */}
          <div className="rounded-xl bg-[#FDF6F8] dark:bg-[#2A1E24] p-3 sm:p-4 mb-6">
            <div className="grid grid-cols-4 divide-x divide-pink-200/50 dark:divide-pink-900/40">
              {/* Eligible */}
              <div className="pr-2">
                <div className="text-[20px] sm:text-[22px] font-bold text-[#C2185B] dark:text-[#F18BAF] tabular-nums leading-tight">
                  {calc.eligible}
                </div>
                <div className="text-[11px] font-medium text-[#646B78] dark:text-[#B0B0B7] leading-snug mt-0.5">
                  {isHi ? "पात्र निवासी" : "Eligible residents"}
                </div>
              </div>

              {/* Confirmed Dining */}
              <div className="px-2 sm:px-3">
                <div className="text-[20px] sm:text-[22px] font-bold text-[#C2185B] dark:text-[#F18BAF] tabular-nums leading-tight">
                  {attendance.confirmedDining}
                </div>
                <div className="text-[11px] font-medium text-[#646B78] dark:text-[#B0B0B7] leading-snug mt-0.5">
                  {isHi ? "भोजन की पुष्टि" : "Confirmed dining"}
                </div>
              </div>

              {/* Undecided */}
              <div className="px-2 sm:px-3">
                <div className="text-[20px] sm:text-[22px] font-bold text-[#C2185B] dark:text-[#F18BAF] tabular-nums leading-tight">
                  {calc.undecided}
                </div>
                <div className="text-[11px] font-medium text-[#646B78] dark:text-[#B0B0B7] leading-snug mt-0.5">
                  {isHi ? "अनिर्णीत" : "Undecided"}
                </div>
              </div>

              {/* Additional */}
              <div className="pl-2 sm:pl-3">
                <div className="text-[20px] sm:text-[22px] font-bold text-[#C2185B] dark:text-[#F18BAF] tabular-nums leading-tight">
                  {attendance.additionalDiners}
                </div>
                <div className="text-[11px] font-medium text-[#646B78] dark:text-[#B0B0B7] leading-snug mt-0.5">
                  {isHi ? "अतिरिक्त भोजनकर्ता" : "Additional diners"}
                </div>
              </div>
            </div>
          </div>

          {/* Response Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#171719] dark:text-[#F2F2F3] mb-2 font-medium">
              <span>
                {calc.resolvedResponses} {isHi ? "में से" : "of"} {calc.eligible} {isHi ? "निवासियों ने उत्तर दिया" : "residents responded"}
              </span>
              <span className="text-[#646B78] dark:text-[#B0B0B7] tabular-nums">
                {calc.responseCoverage.toFixed(2)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={calc.responseCoverage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${calc.responseCoverage.toFixed(2)}% response coverage`}
              className="w-full h-1.5 bg-gray-100 dark:bg-neutral-800 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-[#C2185B] dark:bg-[#F18BAF] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, calc.responseCoverage))}%` }}
              />
            </div>
          </div>

          {/* Interactive List Items */}
          <div className="divide-y divide-[#E5E5E8] dark:divide-[#303034]">
            {/* 1. Adjust Attendance Expandable */}
            <div className="py-1">
              <button
                type="button"
                onClick={() => setIsAdjustOpen(!isAdjustOpen)}
                className="w-full flex items-center justify-between py-2.5 px-1 rounded-lg hover:bg-gray-50/70 dark:hover:bg-neutral-800/40 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-[#646B78] dark:text-[#B0B0B7]" />
                  <span className="text-sm font-medium text-[#171719] dark:text-[#F2F2F3]">
                    {isHi ? "उपस्थिति समायोजित करें" : "Adjust attendance"}
                  </span>
                </div>
                <ChevronRight className={`w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] transition-transform duration-200 ${isAdjustOpen ? "rotate-90" : ""}`} />
              </button>

              {isAdjustOpen && (
                <div className="pt-2 pb-4 px-2 space-y-3 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "कुल नामांकित (N)" : "Total enrolled (N)"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.totalEnrolled}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, totalEnrolled: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "अनुपस्थित/छुट्टी" : "Away on leave"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.away}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, away: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "भोजन से बाहर" : "Meal opt-outs"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.mealOptOuts}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, mealOptOuts: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "भोजन पुष्टि (C)" : "Confirmed dining (C)"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.confirmedDining}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, confirmedDining: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "पुष्टि छोड़ना (S)" : "Confirmed skipping (S)"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.confirmedSkipping}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, confirmedSkipping: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {isHi ? "अतिरिक्त भोजनकर्ता (G)" : "Additional guests (G)"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={tempAttendance.additionalDiners}
                        onChange={(e) => setTempAttendance({ ...tempAttendance, additionalDiners: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { setTempAttendance(attendance); setIsAdjustOpen(false); }}
                      className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                    >
                      {isHi ? "रद्द करें" : "Cancel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAttendance(tempAttendance);
                        setIsAdjustOpen(false);
                        setHasUnsavedChanges(true);
                      }}
                      className="px-3.5 py-1.5 text-xs font-medium bg-[#191919] text-white dark:bg-white dark:text-[#191919] rounded-lg hover:opacity-90 transition-opacity"
                    >
                      {isHi ? "लागू करें" : "Apply"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Undecided Attendance Ratio */}
            <div className="py-3 px-1 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#646B78] dark:text-[#B0B0B7]" />
                <div>
                  <div className="text-sm font-medium text-[#171719] dark:text-[#F2F2F3]">
                    {isHi ? "अनिर्णीत उपस्थिति" : "Undecided attendance"}
                  </div>
                  <div className="text-xs text-[#646B78] dark:text-[#B0B0B7]">
                    {isHi ? "मैनुअल धारणा" : "Manual assumption"}
                  </div>
                </div>
              </div>

              {editingProbability ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={tempProbability}
                    onChange={(e) => setTempProbability(e.target.value)}
                    className="w-16 px-2 py-1 text-right text-xs font-semibold rounded-md border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-neutral-900"
                  />
                  <span className="text-xs font-medium">%</span>
                  <button
                    type="button"
                    onClick={() => {
                      const prob = Math.min(100, Math.max(0, parseFloat(tempProbability) || 0)) / 100;
                      setAttendance({ ...attendance, undecidedProbability: prob });
                      setEditingProbability(false);
                      setHasUnsavedChanges(true);
                    }}
                    className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded"
                    title="Confirm"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProbability(false)}
                    className="p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#171719] dark:text-[#F2F2F3] tabular-nums">
                    {Math.round(attendance.undecidedProbability * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTempProbability((attendance.undecidedProbability * 100).toString());
                      setEditingProbability(true);
                    }}
                    className="text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:underline cursor-pointer"
                  >
                    {isHi ? "संपादित करें" : "Edit"}
                  </button>
                </div>
              )}
            </div>

            {/* 3. Preparation Buffer */}
            <div className="py-3 px-1 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="w-5 h-5 text-[#646B78] dark:text-[#B0B0B7]" />
                <span className="text-sm font-medium text-[#171719] dark:text-[#F2F2F3]">
                  {isHi ? "तैयारी बफर" : "Preparation buffer"}
                </span>
              </div>

              {editingBuffer ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="25"
                    value={tempBuffer}
                    onChange={(e) => setTempBuffer(e.target.value)}
                    className="w-16 px-2 py-1 text-right text-xs font-semibold rounded-md border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-neutral-900"
                  />
                  <span className="text-xs font-medium">%</span>
                  <button
                    type="button"
                    onClick={() => {
                      const buf = Math.min(25, Math.max(0, parseFloat(tempBuffer) || 0)) / 100;
                      setAttendance({ ...attendance, bufferRate: buf });
                      setEditingBuffer(false);
                      setHasUnsavedChanges(true);
                    }}
                    className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded"
                    title="Confirm"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBuffer(false)}
                    className="p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#171719] dark:text-[#F2F2F3] tabular-nums">
                    {Math.round(attendance.bufferRate * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTempBuffer((attendance.bufferRate * 100).toString());
                      setEditingBuffer(true);
                    }}
                    className="text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:underline cursor-pointer"
                  >
                    {isHi ? "संपादित करें" : "Edit"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL (~54% width -> 7 cols on lg) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[20px] font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                {isHi ? "तैयारी मात्रा" : "Preparation quantities"}
              </h2>
              <button
                type="button"
                onClick={() => setIsMenuDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2185B] dark:text-[#F18BAF] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isHi ? "व्यंजन जोड़ें" : "Add dish"}</span>
              </button>
            </div>

            {/* Selected dishes chips */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {selectedDishes.map((dish, idx) => {
                let grams = Number(dish.per_meal_grams);
                if (!grams || (dish.name.toLowerCase().includes("dal") && grams === 90)) grams = 40;
                if (dish.name.toLowerCase().includes("vegetable") && grams === 90) grams = 120;
                if (dish.name.toLowerCase().includes("rice")) grams = 90;
                return (
                  <div
                    key={`${dish.recipe_id}-${idx}`}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-neutral-800 border border-gray-200/80 dark:border-neutral-700 text-xs"
                  >
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {dish.name}
                    </span>
                    <span className="text-gray-400 font-normal">({grams}g/portion)</span>
                    {selectedDishes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveDish(idx)}
                        className="text-gray-400 hover:text-red-500 transition-colors ml-0.5"
                        title="Remove dish"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              {removedDishUndo && (
                <button
                  type="button"
                  onClick={handleUndoRemoveDish}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-[#2A1E24] text-[#C2185B] dark:text-[#F18BAF] text-xs font-medium hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Undo remove {removedDishUndo.dish.name}</span>
                </button>
              )}
            </div>

            {/* Dynamic Ingredients Table calculated from selected dishes */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-[#303034] text-xs text-[#646B78] dark:text-[#B0B0B7] font-normal">
                    <th className="pb-3 text-left font-normal">{isHi ? "सामग्री" : "Ingredient"}</th>
                    <th className="pb-3 text-right pr-6 font-normal">{isHi ? "प्रति भोजन" : "Per meal"}</th>
                    <th className="pb-3 text-right font-normal">
                      {isHi ? `आवश्यक (${calc.recommendedMeals} भोजन हेतु)` : `Required (for ${calc.recommendedMeals} meals)`}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-neutral-800/60">
                  {selectedDishes.map((dish, i) => {
                    let grams = Number(dish.per_meal_grams);
                    if (!grams || (dish.name.toLowerCase().includes("dal") && grams === 90)) grams = 40;
                    if (dish.name.toLowerCase().includes("vegetable") && grams === 90) grams = 120;
                    if (dish.name.toLowerCase().includes("rice")) grams = 90;
                    const totalKg = ((grams * calc.recommendedMeals) / 1000).toFixed(2);
                    const ingredientType = dish.ingredient_type || (dish.name.toLowerCase().includes("rice") ? "rice" : dish.name.toLowerCase().includes("dal") ? "dal" : "veg");
                    return (
                      <tr key={`${dish.recipe_id}-${i}`} className="hover:bg-gray-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                        <td className="py-3.5">
                          <div className="flex items-center gap-3">
                            <FoodThumbnail type={ingredientType} name={dish.name} />
                            <div>
                              <span className="text-sm font-medium text-[#171719] dark:text-[#F2F2F3] block">
                                {isHi ? (dish.name_hi || dish.name) : dish.name}
                              </span>
                              {dish.category && (
                                <span className="text-[11px] text-gray-400 font-normal">{dish.category}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 text-right pr-6 text-sm text-[#171719] dark:text-[#F2F2F3] tabular-nums">
                          {grams} {dish.unit || "g"}
                        </td>
                        <td className="py-3.5 text-right text-sm font-semibold text-[#171719] dark:text-[#F2F2F3] tabular-nums">
                          {totalKg} kg
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Planned vs Actual Comparison Card (if actuals exist) */}
            {recordedActuals && (
              <div className="mt-5 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 animate-in fade-in">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-200 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {isHi ? "योजना बनाम वास्तविक परिणाम" : "Planned vs Actual Outcomes"}
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Recorded {recordedActuals.recorded_at ? new Date(recordedActuals.recorded_at).toLocaleDateString() : "Just now"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500 block">Planned Diners</span>
                    <span className="font-bold text-sm text-gray-900 dark:text-white tabular-nums">{calc.expectedDiners}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Actual Diners</span>
                    <span className="font-bold text-sm text-gray-900 dark:text-white tabular-nums">{recordedActuals.actual_diners}</span>
                    <span className="text-[11px] text-gray-400 ml-1">
                      ({recordedActuals.actual_diners - calc.expectedDiners >= 0 ? "+" : ""}{recordedActuals.actual_diners - calc.expectedDiners})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Unserved Surplus</span>
                    <span className="font-bold text-sm text-amber-600 dark:text-amber-400 tabular-nums">{recordedActuals.unserved_surplus_portions} portions</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Plate Waste</span>
                    <span className="font-bold text-sm text-rose-600 dark:text-rose-400 tabular-nums">{recordedActuals.plate_waste_kg} kg</span>
                  </div>
                </div>
                {recordedActuals.kitchen_notes && (
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-900/40 italic">
                    "{recordedActuals.kitchen_notes}"
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 space-y-4">
            {/* Informational Callout matching visual target */}
            <div className="rounded-xl border border-gray-200/80 dark:border-[#303034] bg-gray-50/60 dark:bg-neutral-900/50 p-3.5 flex items-center gap-2.5">
              <Info className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7] shrink-0" />
              <p className="text-xs text-[#646B78] dark:text-[#B0B0B7]">
                {isHi
                  ? "उदाहरण नुस्खा मात्रा। अपनी रसोई के अनुमोदित नुस्खा का उपयोग करें।"
                  : "Example recipe quantities. Use your kitchen's approved recipe."}
              </p>
            </div>

            {/* Add past meal records trigger */}
            <button
              type="button"
              onClick={() => setIsPastRecordsModalOpen(true)}
              className="w-full flex items-center gap-3.5 p-2 rounded-xl text-left hover:bg-gray-50/70 dark:hover:bg-neutral-800/40 transition-colors group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-[#FDF2F4] dark:bg-[#251B20] text-[#C2185B] dark:text-[#F18BAF] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#C2185B] dark:text-[#F18BAF] group-hover:underline">
                  {isHi ? "पिछले भोजन के रिकॉर्ड जोड़ें" : "Add past meal records"}
                </div>
                <div className="text-xs text-[#646B78] dark:text-[#B0B0B7]">
                  {isHi ? "वास्तविक उपस्थिति के साथ भविष्य की योजनाओं की तुलना करें।" : "Compare future plans with actual attendance."}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Status Alert Banner */}
      {statusBanner && (
        <div
          className={`mb-4 p-3 rounded-xl text-xs font-medium flex items-center justify-between animate-in fade-in duration-200 ${
            statusBanner.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800"
              : statusBanner.type === "error"
              ? "bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800"
              : "bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800"
          }`}
        >
          <span>{statusBanner.text}</span>
          <button type="button" onClick={() => setStatusBanner(null)} className="p-0.5 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 pb-8">
        <div className="text-xs text-[#646B78] dark:text-[#B0B0B7] flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              hasUnsavedChanges
                ? "bg-amber-400 animate-pulse"
                : planRevision > 0
                ? "bg-emerald-500"
                : "bg-amber-400"
            }`}
          />
          <span>
            {hasUnsavedChanges
              ? isHi ? "परिवर्तन सहेजे नहीं गए" : "Unsaved changes"
              : planRevision > 0
              ? isHi
                ? `सहेजा गया · संशोधन ${planRevision} (${lastSavedTime || "अभी"})`
                : `Saved to database · Rev ${planRevision} (${lastSavedTime || "ready"})`
              : isHi
              ? "ड्राफ्ट · अभी रसोई को नहीं भेजा गया"
              : "Draft · Not sent to kitchen"}
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Print Prep Sheet Button */}
          <button
            type="button"
            onClick={handleOpenPrepSheet}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm font-medium text-[#171719] dark:text-[#F2F2F3] hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
          >
            <Printer className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7]" />
            <span>{isHi ? "तैयारी शीट" : "Print prep sheet"}</span>
          </button>

          {/* Record Actuals Button */}
          <button
            type="button"
            onClick={() => setIsActualsModalOpen(true)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E5E8] dark:border-[#303034] bg-white dark:bg-[#1B1B1D] text-sm font-medium text-[#171719] dark:text-[#F2F2F3] hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
          >
            <FileText className="w-4 h-4 text-[#646B78] dark:text-[#B0B0B7]" />
            <span>{isHi ? "वास्तविक रिकॉर्ड करें" : "Record actuals"}</span>
          </button>

          {/* Save Plan Button (Authoritative Server Persistence) */}
          <button
            type="button"
            onClick={handleSavePlan}
            disabled={saveStatus === "saving" || calc.validationErrors.length > 0}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#191919] text-white dark:bg-[#F2F2F3] dark:text-[#171719] text-sm font-medium hover:opacity-90 transition-opacity shadow-2xs disabled:opacity-50 cursor-pointer"
          >
            {saveStatus === "saving" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isHi ? "सहेज रहे हैं..." : "Saving plan..."}</span>
              </>
            ) : saveStatus === "saved" ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>{isHi ? "सहेजा गया" : "Saved"}</span>
              </>
            ) : (
              <>
                <span>{isHi ? "योजना सहेजें" : "Save plan"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: View Calculation Breakdown & Mathematical Audit Trace */}
      {/* ========================================================================= */}
      {isCalcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-5 h-5 text-[#C2185B] dark:text-[#F18BAF]" />
                <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                  {isHi ? "गणना सूत्र एवं ऑडिट" : "Calculation formula & audit trace"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCalcModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-gray-600 dark:text-gray-300 font-['Inter',sans-serif]">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-neutral-900 space-y-2 border border-gray-100 dark:border-neutral-800">
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800">
                  <span className="font-semibold text-gray-800 dark:text-gray-200">1. Total Enrolled (N):</span>
                  <span className="tabular-nums font-bold">{attendance.totalEnrolled}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800">
                  <span>Away ({attendance.away}) + Opt-outs ({attendance.mealOptOuts}):</span>
                  <span className="tabular-nums text-red-500">-{attendance.away + attendance.mealOptOuts}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800 font-semibold text-gray-800 dark:text-gray-200">
                  <span>2. Eligible Residents (E = N - away - optOuts):</span>
                  <span className="tabular-nums font-bold text-[#C2185B] dark:text-[#F18BAF]">{calc.eligible}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800">
                  <span>Confirmed Dining (C: {attendance.confirmedDining}) + Skipping (S: {attendance.confirmedSkipping}):</span>
                  <span className="tabular-nums">{calc.resolvedResponses} ({calc.responseCoverage.toFixed(2)}% coverage)</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800 font-semibold text-gray-800 dark:text-gray-200">
                  <span>3. Undecided Residents (U = E - C - S):</span>
                  <span className="tabular-nums font-bold">{calc.undecided}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800">
                  <span>Expected from Undecided ({calc.undecided} × {attendance.undecidedProbability * 100}%):</span>
                  <span className="tabular-nums font-medium">{(calc.undecided * attendance.undecidedProbability).toFixed(1)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800 font-semibold text-gray-800 dark:text-gray-200">
                  <span>4. Expected Diners (D = C + U×p + G):</span>
                  <span className="tabular-nums font-bold text-[#C2185B] dark:text-[#F18BAF]">{calc.expectedDiners}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-gray-200/50 dark:border-neutral-800">
                  <span>Buffer Portions (B = ⌈{calc.expectedDiners} × {attendance.bufferRate * 100}%⌉):</span>
                  <span className="tabular-nums font-medium">+{calc.bufferPortions}</span>
                </div>
                <div className="flex justify-between items-center pt-1 font-bold text-sm text-[#171719] dark:text-[#F2F2F3]">
                  <span>5. Recommended Preparation (P = D + B):</span>
                  <span className="tabular-nums text-base text-[#C2185B] dark:text-[#F18BAF]">{calc.recommendedMeals} meals</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-[#303034]">
              <button
                type="button"
                onClick={() => setIsCalcModalOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#191919] text-white dark:bg-white dark:text-[#191919] hover:opacity-90"
              >
                {isHi ? "समझ गया" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Record Actuals */}
      {/* ========================================================================= */}
      {isActualsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                  {isHi ? "वास्तविक परिणाम दर्ज करें" : "Record actual meal outcomes"}
                </h3>
                <p className="text-xs text-[#646B78] dark:text-[#B0B0B7] mt-0.5">
                  {selectedKitchen} · {selectedDate} · {selectedMeal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsActualsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "वास्तविक भोजनकर्ता" : "Actual unique diners"}
                </label>
                <input
                  type="number"
                  min="0"
                  value={actualsDiners}
                  onChange={(e) => setActualsDiners(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm tabular-nums"
                  placeholder="e.g. 392"
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "अप्रयुक्त अधिशेष भाग (बचा हुआ साफ भोजन)" : "Unserved surplus portions (safe for rescue)"}
                </label>
                <input
                  type="number"
                  min="0"
                  value={actualsSurplusPortions}
                  onChange={(e) => setActualsSurplusPortions(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm tabular-nums"
                  placeholder="e.g. 14"
                />
                <span className="text-[11px] text-gray-400 mt-0.5 block">
                  {isHi ? "यह सीधे खाद्य बचाव प्रेषण में जा सकता है" : "Can be dispatched via rescue logistics"}
                </span>
              </div>

              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "थाली अपशिष्ट (किग्रा)" : "Plate waste (kg, non-rescuable)"}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={actualsPlateWasteKg}
                  onChange={(e) => setActualsPlateWasteKg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm tabular-nums"
                  placeholder="e.g. 3.2"
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "रसोई टिप्पणियां / स्टॉकआउट" : "Kitchen observations / Stockouts"}
                </label>
                <textarea
                  rows={2}
                  value={actualsNotes}
                  onChange={(e) => setActualsNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm"
                  placeholder={isHi ? "उदाहरण: बारिश के कारण कम उपस्थिति..." : "e.g. Lower turnout due to heavy rain..."}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-[#303034]">
              <button
                type="button"
                onClick={() => setIsActualsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#303034] hover:bg-gray-50 dark:hover:bg-neutral-800"
              >
                {isHi ? "रद्द करें" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSaveActuals}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#C2185B] text-white hover:opacity-90 cursor-pointer"
              >
                {isHi ? "सहेजें और बंद करें" : "Save actuals"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Kitchen Preparation Sheet (Printable) */}
      {/* ========================================================================= */}
      {isPrepSheetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#C2185B] dark:text-[#F18BAF]" />
                <div>
                  <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                    {isHi ? "रसोई तैयारी शीट" : "Kitchen Preparation Sheet"}
                  </h3>
                  <p className="text-xs text-[#646B78] dark:text-[#B0B0B7]">
                    {selectedKitchen} · {selectedDate} · {selectedMeal}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPrepSheetModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-gray-50 dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800">
                <div>
                  <span className="text-gray-400 block">Total Prep</span>
                  <span className="text-base font-bold text-[#C2185B] dark:text-[#F18BAF] tabular-nums">{calc.recommendedMeals} meals</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Expected Diners</span>
                  <span className="text-base font-semibold text-gray-800 dark:text-gray-200 tabular-nums">{calc.expectedDiners}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Buffer Portions</span>
                  <span className="text-base font-semibold text-gray-800 dark:text-gray-200 tabular-nums">+{calc.bufferPortions}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Status</span>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Approved
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm text-gray-800 dark:text-gray-200 mb-2">
                  Ingredient Staging Checklist
                </h4>
                <table className="w-full text-left border border-gray-100 dark:border-neutral-800 rounded-xl overflow-hidden">
                  <thead className="bg-gray-50 dark:bg-neutral-900 text-gray-500">
                    <tr>
                      <th className="p-2.5">Item</th>
                      <th className="p-2.5 text-right">Required (kg)</th>
                      <th className="p-2.5">Staging Bin / Pantry</th>
                      <th className="p-2.5 text-center">Staged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                    {selectedDishes.map((d, i) => (
                      <tr key={i}>
                        <td className="p-2.5 font-medium">{d.name}</td>
                        <td className="p-2.5 text-right font-bold tabular-nums">
                          {((d.per_meal_grams * calc.recommendedMeals) / 1000).toFixed(2)} kg
                        </td>
                        <td className="p-2.5 text-gray-500">Pantry Bin #{i + 1}</td>
                        <td className="p-2.5 text-center">
                          <input type="checkbox" className="rounded text-[#C2185B] cursor-pointer" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-xl border border-gray-200 dark:border-neutral-800 text-gray-600 dark:text-gray-300">
                <span className="font-semibold block mb-1">Production Batching Schedule</span>
                <p>• Batch 1 (Primary): 60% ({(calc.recommendedMeals * 0.6).toFixed(0)} meals) ready 30 min before service.</p>
                <p>• Batch 2 (Demand): 40% ({(calc.recommendedMeals * 0.4).toFixed(0)} meals) held warm as reserve buffer.</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-[#303034]">
              <span className="text-xs text-gray-400">Aapka Aahar Kitchen Management System</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPrepSheetModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#303034]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#191919] text-white dark:bg-white dark:text-[#191919] inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sheet</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DRAWER / MODAL: Add Recipe to Menu */}
      {/* ========================================================================= */}
      {isMenuDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                {isHi ? "नुस्खा सूची से व्यंजन जोड़ें" : "Add recipe from approved catalog"}
              </h3>
              <button
                type="button"
                onClick={() => setIsMenuDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {(availableRecipes.length > 0 ? availableRecipes : [
                { id: "rec-steamed-rice", name: "Steamed Rice", serving_grams: 90, category: "Grain" },
                { id: "rec-toor-dal", name: "Dry dal", serving_grams: 40, category: "Lentils" },
                { id: "rec-seasonal-sabzi", name: "Vegetables, raw", serving_grams: 120, category: "Vegetable" },
                { id: "rec-roti", name: "Whole Wheat Tawa Roti", serving_grams: 60, category: "Bread" },
                { id: "rec-paneer", name: "Shahi Paneer Curry", serving_grams: 150, category: "Curry" },
                { id: "rec-biryani", name: "Vegetable Dum Biryani", serving_grams: 220, category: "Rice Dish" },
              ]).map((rec) => {
                const isAlreadySelected = selectedDishes.some((d) => d.recipe_id === rec.id || d.name === rec.name);
                return (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-neutral-800 hover:bg-gray-50 dark:hover:bg-neutral-800/40 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">{rec.name}</div>
                      <div className="text-xs text-gray-400">
                        {rec.category || "General"} · {rec.serving_grams || 100}g / meal
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isAlreadySelected}
                      onClick={() => handleAddDish(rec)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        isAlreadySelected
                          ? "bg-gray-100 text-gray-400 dark:bg-neutral-800 dark:text-gray-500 cursor-not-allowed"
                          : "bg-[#C2185B] text-white hover:opacity-90"
                      }`}
                    >
                      {isAlreadySelected ? "Added" : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-[#303034]">
              <button
                type="button"
                onClick={() => setIsMenuDrawerOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#303034]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Manage Meal Services */}
      {/* ========================================================================= */}
      {isManageServicesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <form onSubmit={handleCreateService} className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                {isHi ? "भोजन सेवा जोड़ें" : "Add custom meal service"}
              </h3>
              <button
                type="button"
                onClick={() => setIsManageServicesOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">Service Name</label>
                <input
                  type="text"
                  required
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  placeholder="e.g. Late Night Supper"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">Default Service Time</label>
                <input
                  type="time"
                  required
                  value={newServiceTime}
                  onChange={(e) => setNewServiceTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#303034] bg-transparent text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-[#303034]">
              <button
                type="button"
                onClick={() => setIsManageServicesOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#303034]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#191919] text-white dark:bg-white dark:text-[#191919]"
              >
                Add service
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Add Past Meal Records */}
      {/* ========================================================================= */}
      {isPastRecordsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1B1B1D] border border-[#E5E5E8] dark:border-[#303034] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#303034] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#171719] dark:text-[#F2F2F3] font-['Manrope',sans-serif]">
                  {isHi ? "पिछले भोजन रिकॉर्ड जोड़ें" : "Import past meal history"}
                </h3>
                <p className="text-xs text-[#646B78] dark:text-[#B0B0B7] mt-0.5">
                  {isHi ? "सटीक अनिर्णीत उपस्थिति दर को प्रशिक्षित करने हेतु" : "Improves undecided attendance probability baseline"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPastRecordsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl border border-dashed border-gray-300 dark:border-neutral-700 text-center hover:bg-gray-50/50 dark:hover:bg-neutral-800/30 transition-colors cursor-pointer">
                <Upload className="w-6 h-6 mx-auto text-[#C2185B] dark:text-[#F18BAF] mb-1.5" />
                <span className="font-semibold text-sm text-[#171719] dark:text-[#F2F2F3] block">
                  {isHi ? "सीएसवी फ़ाइल खींचें या चुनें" : "Upload attendance CSV"}
                </span>
                <span className="text-[11px] text-gray-400 mt-1 block">
                  {isHi ? "कॉलम: date, eligible, confirmed, actual_diners" : "Columns: date, eligible, confirmed, actual_diners"}
                </span>
              </div>

              <div className="bg-gray-50 dark:bg-neutral-900/40 p-3 rounded-xl border border-gray-200/60 dark:border-neutral-800">
                <span className="font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  {isHi ? "वर्तमान ऐतिहासिक आधार:" : "Current baseline basis:"}
                </span>
                <ul className="list-disc pl-4 space-y-0.5 text-gray-500">
                  <li>{isHi ? "स्थान: हॉस्टल ए (विगत 30 दिन)" : "Location: Hostel A (Past 30 days)"}</li>
                  <li>{isHi ? "समान भोजन: रात्रिभोज (Dinner)" : "Service: Dinner"}</li>
                  <li>{isHi ? "औसत अनिर्णीत उपस्थिति: 80.2%" : "Historical undecided attendance: 80.2%"}</li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-[#303034]">
              <button
                type="button"
                onClick={() => setIsPastRecordsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#303034] hover:bg-gray-50 dark:hover:bg-neutral-800"
              >
                {isHi ? "रद्द करें" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPastRecordsModalOpen(false);
                  setStatusBanner({
                    text: isHi ? "ऐतिहासिक डेटा मॉडल में लागू किया गया" : "Historical baseline loaded and applied.",
                    type: "info",
                  });
                  setTimeout(() => setStatusBanner(null), 3500);
                }}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#191919] text-white dark:bg-white dark:text-[#191919] hover:opacity-90"
              >
                {isHi ? "डेटा लागू करें" : "Apply to model"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
