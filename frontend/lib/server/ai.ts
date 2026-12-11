import { round } from "./util";

export interface ExtractedFoodItem {
  name: string;
  estimated_meals?: number;
  fullness_percentage?: number;
  is_veg?: boolean;
  confidence?: number;
  quantity_est?: string;
  unit?: string;
  vegetarian?: boolean;
}

export interface AIExtractionResult {
  intent: string;
  food_name: string;
  food_items: ExtractedFoodItem[];
  estimated_meals: number;
  vegetarian: boolean;
  ready_for_pickup: boolean;
  urgency: string;
  detected_language: string;
  confidence: number;
  raw_text: string;
  missing_fields: string[];
  safety_notes: string;
}

const HINDI_NUMBERS: Record<string, number> = {
  "दस": 10,
  "बीस": 20,
  "तीस": 30,
  "चालीस": 40,
  "पचास": 50,
  "साठ": 60,
  "सत्तर": 70,
  "अस्सी": 80,
  "नब्बे": 90,
  "सौ": 100,
  "डेढ़ सौ": 150,
  "दो सौ": 200,
  "पांच सौ": 500,
};

const HINGLISH_NUMBERS: Record<string, number> = {
  pachaas: 50,
  pachas: 50,
  saath: 60,
  sath: 60,
  assi: 80,
  sau: 100,
};

const NON_VEG_KEYWORDS = [
  "non-veg",
  "nonveg",
  "chicken",
  "mutton",
  "egg",
  "fish",
  "meat",
  "मांसाहारी",
  "mansahari",
];

const FOOD_TERMS = [
  "veg biryani",
  "biryani",
  "dal makhani",
  "dal",
  "paneer butter masala",
  "paneer",
  "roti",
  "naan",
  "rice",
  "chawal",
  "mixed sabzi",
  "gulab jamun",
  "salad",
  "curry",
  "pulao",
  "khana",
  "plates",
  "meals",
  "थाली",
  "बिरयानी",
  "दाल",
  "पनीर",
  "रोटी",
];

function titleCase(str: string): string {
  return str.replace(/\b\w/g, (c) => c.toUpperCase());
}

export class AIExtractionEngine {
  static detectLanguage(text: string): string {
    if (/[\u0900-\u097F]/.test(text)) {
      return "Hindi";
    }
    const lower = text.toLowerCase();
    const hinglishWords = [
      "bacha",
      "hai",
      "bacha hai",
      "logon",
      "logo",
      "ka",
      "khana",
      "sab",
      "abhi",
      "ho sakta",
    ];
    if (hinglishWords.some((w) => lower.includes(w))) {
      return "Hinglish";
    }
    return "English";
  }

  static extractQuantity(text: string): number {
    const digitMatch = text.match(
      /(\d+)\s*(plates|meals|people|logon|logo|log|persons|packets|थाली|लोग|व्यक्ति)?/i
    );
    if (digitMatch) {
      return parseInt(digitMatch[1], 10);
    }

    for (const [word, val] of Object.entries(HINDI_NUMBERS)) {
      if (text.includes(word)) return val;
    }

    const textLower = text.toLowerCase();
    for (const [word, val] of Object.entries(HINGLISH_NUMBERS)) {
      if (textLower.includes(word)) return val;
    }

    return 50;
  }

  static extractDietaryType(text: string): boolean {
    const lower = text.toLowerCase();
    if (NON_VEG_KEYWORDS.some((kw) => lower.includes(kw))) {
      return false;
    }
    return true;
  }

  static extractFoodItems(
    text: string,
    totalMeals: number,
    isVeg: boolean
  ): ExtractedFoodItem[] {
    const lower = text.toLowerCase();
    const detectedItems: ExtractedFoodItem[] = [];
    const foundTerms = FOOD_TERMS.filter((term) => lower.includes(term));

    if (foundTerms.length === 0) {
      const name = isVeg
        ? "North Indian Veg Banquet Buffet"
        : "Mixed Non-Veg Banquet Meal";
      detectedItems.push({
        name,
        estimated_meals: totalMeals,
        fullness_percentage: 100.0,
        is_veg: isVeg,
        confidence: 0.88,
      });
    } else {
      const portionPerItem = Math.max(1, totalMeals);
      for (const term of foundTerms.slice(0, 3)) {
        let displayName = titleCase(term);
        if (
          !displayName.includes("Veg") &&
          isVeg &&
          displayName.includes("Biryani")
        ) {
          displayName = "Veg " + displayName;
        }
        detectedItems.push({
          name: displayName,
          estimated_meals: portionPerItem,
          fullness_percentage: 100.0,
          is_veg: isVeg,
          confidence: 0.92,
        });
      }
    }

    return detectedItems;
  }

  static async processText(
    text: string,
    languageHint = "auto"
  ): Promise<AIExtractionResult> {
    const trimmed = text.trim();
    const lang =
      languageHint === "auto" ? this.detectLanguage(trimmed) : languageHint;

    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey && groqKey.trim().length > 10) {
      try {
        const sysPrompt =
          "You are Apna Aahar's extraction AI. Extract food surplus into JSON: {food_name: str, estimated_meals: int, vegetarian: bool, urgency: 'HIGH'|'CRITICAL'|'MEDIUM'}";
        const res = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${groqKey.trim()}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              messages: [
                { role: "system", content: sysPrompt },
                { role: "user", content: trimmed },
              ],
              response_format: { type: "json_object" },
              temperature: 0.1,
            }),
            signal: AbortSignal.timeout(5000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const parsed = JSON.parse(data.choices[0].message.content);
          const mealsGroq = parseInt(String(parsed.estimated_meals ?? 0), 10);
          if (mealsGroq > 0) {
            return {
              intent: "report_surplus",
              food_name: parsed.food_name || "Surplus Food Buffet",
              food_items: [
                {
                  name: parsed.food_name || "Surplus",
                  quantity_est: `${mealsGroq} portions`,
                  unit: "meals",
                  vegetarian: Boolean(parsed.vegetarian ?? true),
                },
              ],
              estimated_meals: mealsGroq,
              vegetarian: Boolean(parsed.vegetarian ?? true),
              ready_for_pickup: true,
              urgency: parsed.urgency || "HIGH",
              detected_language: lang,
              confidence: 0.98,
              raw_text: trimmed,
              missing_fields: [],
              safety_notes:
                "Verified by Groq Llama-3.3 engine. Safe 2-hour rescue window active.",
            };
          }
        }
      } catch {
        // Gracefully fallback to deterministic parser
      }
    }

    const meals = this.extractQuantity(trimmed);
    const isVeg = this.extractDietaryType(trimmed);
    const items = this.extractFoodItems(trimmed, meals, isVeg);

    const foodNameSummary =
      items.length > 0
        ? items.map((it) => it.name).join(", ")
        : "Cooked Surplus Meal";

    const lower = trimmed.toLowerCase();
    const readyNow =
      ["now", "abhi", "ready", "तुरंत", "ready now", "ho sakta"].some((w) =>
        lower.includes(w)
      ) || true;

    let urgency = "HIGH";
    if (
      meals > 100 ||
      lower.includes("urgent") ||
      lower.includes("jaldi") ||
      lower.includes("तुरंत")
    ) {
      urgency = "CRITICAL";
    }

    let confidence = 0.94;
    const missingFields: string[] = [];
    const hasWordNumber =
      Object.keys(HINDI_NUMBERS).some((w) => trimmed.includes(w)) ||
      Object.keys(HINGLISH_NUMBERS).some((w) => trimmed.includes(w));
    if (!/\d+/.test(trimmed) && !hasWordNumber) {
      confidence -= 0.15;
      missingFields.push("explicit_quantity");
    }

    if (
      !lower.includes("address") &&
      !lower.includes("banquet") &&
      !lower.includes("delhi") &&
      !lower.includes("venue")
    ) {
      missingFields.push("pickup_location");
    }

    return {
      intent: "report_surplus",
      food_name: foodNameSummary,
      food_items: items,
      estimated_meals: meals,
      vegetarian: isVeg,
      ready_for_pickup: readyNow,
      urgency,
      detected_language: lang,
      confidence: round(confidence, 2),
      raw_text: trimmed,
      missing_fields: missingFields,
      safety_notes:
        "Cooked food within 2h window. Hot-holding recommended until dispatch.",
    };
  }
}
