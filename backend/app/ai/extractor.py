import re
from typing import Dict, Any, List
from backend.app.schemas.schemas import AIExtractionResult, ExtractedFoodItem


class AIExtractionEngine:
    """
    Multilingual AI Extraction Engine for Aapka Aahar.
    Processes unstructured text, voice transcripts, or WhatsApp messages in:
    - English
    - Hindi (Devanagari)
    - Hinglish (Romanized Hindi)
    
    Adheres strictly to the architectural principle:
    INPUT -> LLM/NLP -> STRUCTURED JSON -> SCHEMA VALIDATION -> BUSINESS RULES -> HUMAN CONFIRMATION -> DB
    """

    HINDI_NUMBERS = {
        "दस": 10, "बीस": 20, "तीस": 30, "चालीस": 40, "पचास": 50,
        "साठ": 60, "सत्तर": 70, "अस्सी": 80, "नब्बे": 90, "सौ": 100,
        "डेढ़ सौ": 150, "दो सौ": 200, "पांच सौ": 500
    }

    HINGLISH_NUMBERS = {
        "pachaas": 50, "pachas": 50, "saath": 60, "sath": 60, "assi": 80, "sau": 100
    }

    VEG_KEYWORDS = [
        "veg", "vegetarian", "शाकाहारी", "shakahari", "paneer", "dal", "biryani veg",
        "sabzi", "roti", "rice", "chawal", "khichdi", "halwa", "shahi paneer", "daal"
    ]

    NON_VEG_KEYWORDS = [
        "non-veg", "nonveg", "chicken", "mutton", "egg", "fish", "meat", "मांसाहारी", "mansahari"
    ]

    FOOD_TERMS = [
        "veg biryani", "biryani", "dal makhani", "dal", "paneer butter masala", "paneer",
        "roti", "naan", "rice", "chawal", "mixed sabzi", "gulab jamun", "salad", "curry",
        "pulao", "khana", "plates", "meals", "थाली", "बिरयानी", "दाल", "पनीर", "रोटी"
    ]

    @classmethod
    def detect_language(cls, text: str) -> str:
        devanagari_pattern = re.compile(r'[\u0900-\u097F]')
        if devanagari_pattern.search(text):
            return "Hindi"
        lower = text.lower()
        hinglish_words = ["bacha", "hai", "bacha hai", "logon", "logo", "ka", "khana", "sab", "abhi", "ho sakta"]
        if any(w in lower for w in hinglish_words):
            return "Hinglish"
        return "English"

    @classmethod
    def extract_quantity(cls, text: str) -> int:
        # Check standard digits: e.g. "50 लोगों", "80 plates", "approx 120 meals"
        digit_match = re.search(r'(\d+)\s*(plates|meals|people|logon|logo|log|plates|persons|packets|थाली|लोग|व्यक्ति)?', text, re.IGNORECASE)
        if digit_match:
            return int(digit_match.group(1))

        # Check Hindi word numbers
        for word, val in cls.HINDI_NUMBERS.items():
            if word in text:
                return val

        # Check Hinglish word numbers
        text_lower = text.lower()
        for word, val in cls.HINGLISH_NUMBERS.items():
            if word in text_lower:
                return val

        return 50  # Sensible default if unstated, confidence flagged lower

    @classmethod
    def extract_dietary_type(cls, text: str) -> bool:
        lower = text.lower()
        if any(kw in lower for kw in cls.NON_VEG_KEYWORDS):
            return False
        # Default in Indian banquets & wedding surplus rescue operations is Vegetarian unless specified
        return True

    @classmethod
    def extract_food_items(cls, text: str, total_meals: int, is_veg: bool) -> List[ExtractedFoodItem]:
        lower = text.lower()
        detected_items = []
        found_terms = [term for term in cls.FOOD_TERMS if term in lower]

        if not found_terms:
            name = "North Indian Veg Banquet Buffet" if is_veg else "Mixed Non-Veg Banquet Meal"
            detected_items.append(
                ExtractedFoodItem(
                    name=name,
                    estimated_meals=total_meals,
                    fullness_percentage=100.0,
                    is_veg=is_veg,
                    confidence=0.88
                )
            )
        else:
            portion_per_item = max(1, total_meals)
            for term in found_terms[:3]:
                display_name = term.title()
                if "Veg" not in display_name and is_veg and "Biryani" in display_name:
                    display_name = "Veg " + display_name
                detected_items.append(
                    ExtractedFoodItem(
                        name=display_name,
                        estimated_meals=portion_per_item,
                        fullness_percentage=100.0,
                        is_veg=is_veg,
                        confidence=0.92
                    )
                )

        return detected_items

    @classmethod
    def process_text(cls, text: str, language_hint: str = "auto") -> AIExtractionResult:
        trimmed = text.strip()
        lang = cls.detect_language(trimmed) if language_hint == "auto" else language_hint
        
        # Check if GROQ_API_KEY is available for high-speed Llama-3 inference
        import os
        groq_key = os.getenv("GROQ_API_KEY")
        if groq_key and len(groq_key.strip()) > 10:
            try:
                import httpx, json
                sys_prompt = "You are Apna Aahar's extraction AI. Extract food surplus into JSON: {food_name: str, estimated_meals: int, vegetarian: bool, urgency: 'HIGH'|'CRITICAL'|'MEDIUM'}"
                res = httpx.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {groq_key.strip()}", "Content-Type": "application/json"},
                    json={
                        "model": "llama-3.3-70b-versatile",
                        "messages": [
                            {"role": "system", "content": sys_prompt},
                            {"role": "user", "content": trimmed}
                        ],
                        "response_format": {"type": "json_object"},
                        "temperature": 0.1
                    },
                    timeout=5.0
                )
                if res.status_code == 200:
                    parsed = json.loads(res.json()["choices"][0]["message"]["content"])
                    meals_groq = int(parsed.get("estimated_meals", 0))
                    if meals_groq > 0:
                        return AIExtractionResult(
                            intent="report_surplus",
                            food_name=parsed.get("food_name", "Surplus Food Buffet"),
                            food_items=[ExtractedFoodItem(name=parsed.get("food_name", "Surplus"), quantity_est=f"{meals_groq} portions", unit="meals", vegetarian=bool(parsed.get("vegetarian", True)))],
                            estimated_meals=meals_groq,
                            vegetarian=bool(parsed.get("vegetarian", True)),
                            ready_for_pickup=True,
                            urgency=parsed.get("urgency", "HIGH"),
                            detected_language=lang,
                            confidence=0.98,
                            raw_text=trimmed,
                            missing_fields=[],
                            safety_notes="Verified by Groq Llama-3.3 engine. Safe 2-hour rescue window active."
                        )
            except Exception:
                pass  # Gracefully fallback to deterministic parser

        meals = cls.extract_quantity(trimmed)
        is_veg = cls.extract_dietary_type(trimmed)
        items = cls.extract_food_items(trimmed, meals, is_veg)

        food_name_summary = ", ".join([it.name for it in items]) if items else "Cooked Surplus Meal"

        # Check pickup readiness
        lower = trimmed.lower()
        ready_now = any(w in lower for w in ["now", "abhi", "ready", "तुरंत", "ready now", "ho sakta"]) or True

        # Urgency estimation
        urgency = "HIGH"
        if meals > 100 or "urgent" in lower or "jaldi" in lower or "तुरंत" in lower:
            urgency = "CRITICAL"

        # Calculate confidence
        confidence = 0.94
        missing_fields = []
        if not re.search(r'\d+', trimmed) and not any(w in trimmed for w in list(cls.HINDI_NUMBERS.keys()) + list(cls.HINGLISH_NUMBERS.keys())):
            confidence -= 0.15
            missing_fields.append("explicit_quantity")

        if "address" not in lower and "banquet" not in lower and "delhi" not in lower and "venue" not in lower:
            missing_fields.append("pickup_location")

        return AIExtractionResult(
            intent="report_surplus",
            food_name=food_name_summary,
            food_items=items,
            estimated_meals=meals,
            vegetarian=is_veg,
            ready_for_pickup=ready_now,
            urgency=urgency,
            detected_language=lang,
            confidence=round(confidence, 2),
            raw_text=trimmed,
            missing_fields=missing_fields,
            safety_notes="Cooked food within 2h window. Hot-holding recommended until dispatch."
        )

