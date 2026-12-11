import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class CircularListing(BaseModel):
    listing_id: str
    food_name: str
    grade: str  # GRADE_A, GRADE_B, GRADE_C, GRADE_D
    grade_label: str
    destination_type: str  # NGO_HUMAN, SECONDARY_COMMERCIAL, ANIMAL_FEED, BIOGAS_COMPOST
    quantity_kg: float
    estimated_meals: int
    original_price_inr: float
    current_price_inr: float
    discount_pct: int
    donor_name: str
    donor_location: str
    distance_km: float
    minutes_remaining: int
    status: str  # AVAILABLE, RESERVED, DISPATCHED
    safety_certification: str


class CircularSummary(BaseModel):
    total_active_listings: int
    grade_a_ngo_count: int
    grade_b_secondary_count: int
    grade_c_animal_count: int
    grade_d_biogas_count: int
    total_kg_diverted: float
    economic_value_recovered_inr: float
    listings: List[CircularListing]


class CircularNetworkEngine:
    """
    4-Tier Circular Food Waste & Secondary Redistribution Network.
    Automates matching across:
      - Tier A: Human Free Food Rescue (NGOs/Shelters)
      - Tier B: Secondary Commercial Buyers (Cloud kitchens / Discount re-processors)
      - Tier C: Animal Feed & Livestock
      - Tier D: Anaerobic Digesters / Biogas & Soil Composting
    """

    _LISTINGS: List[Dict[str, Any]] = [
        # Grade B: Secondary Commercial & Reprocessing
        {
            "listing_id": "CIRC-B-101",
            "food_name": "Premium Basmati Pulao (Cooked 2h ago)",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Commercial Fast-Rescue",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 65.0,
            "estimated_meals": 232,
            "original_price_inr": 6500.0,
            "current_price_inr": 2600.0,
            "discount_pct": 60,
            "donor_name": "Royal Palm Banquets",
            "donor_location": "Chattarpur Enclave, New Delhi",
            "distance_km": 3.8,
            "minutes_remaining": 75,
            "status": "AVAILABLE",
            "safety_certification": "Hot-held at 68°C. Microbially safe for re-serving within 90 mins."
        },
        {
            "listing_id": "CIRC-B-102",
            "food_name": "Surplus Fresh Paneer Cubes (Raw Cold-Chain)",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Bulk Ingredient Surplus",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 40.0,
            "estimated_meals": 180,
            "original_price_inr": 12000.0,
            "current_price_inr": 6000.0,
            "discount_pct": 50,
            "donor_name": "Delhi Milk Processing Hub Line 3",
            "donor_location": "Okhla Phase II, New Delhi",
            "distance_km": 6.2,
            "minutes_remaining": 180,
            "status": "AVAILABLE",
            "safety_certification": "Kept at 3.5°C cold chain. Ideal for restaurant gravy base prep."
        },
        {
            "listing_id": "CIRC-B-103",
            "food_name": "B Grade Himalayan Royal Delicious Apples",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Secondary Fruit Market",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 250.0,
            "estimated_meals": 850,
            "original_price_inr": 25000.0,
            "current_price_inr": 9500.0,
            "discount_pct": 62,
            "donor_name": "Ramgarh Fruit Growers Cooperative",
            "donor_location": "Bhowali-Ramgarh Belt, Nainital",
            "distance_km": 8.5,
            "minutes_remaining": 480,
            "status": "AVAILABLE",
            "safety_certification": "Slight cosmetic skin blemishes, 100% sound pulp. Perfect for jam/puree."
        },
        {
            "listing_id": "CIRC-B-104",
            "food_name": "Overstocked Whole Wheat Artisan Loaves",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Bakery Clearance",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 55.0,
            "estimated_meals": 220,
            "original_price_inr": 8250.0,
            "current_price_inr": 2475.0,
            "discount_pct": 70,
            "donor_name": "Emerald Organic Bakery",
            "donor_location": "Community Center, Saket, New Delhi",
            "distance_km": 4.6,
            "minutes_remaining": 110,
            "status": "AVAILABLE",
            "safety_certification": "Baked this morning, 0 preservatives. Excellent for croutons & breadcrumbs."
        },
        {
            "listing_id": "CIRC-B-105",
            "food_name": "Cold-Pressed Mustard Oil Cake & Flour Meal",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Food Processing Surplus",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 140.0,
            "estimated_meals": 0,
            "original_price_inr": 7000.0,
            "current_price_inr": 3150.0,
            "discount_pct": 55,
            "donor_name": "Haldwani Agro Oil Processors",
            "donor_location": "Transport Nagar, Haldwani",
            "distance_km": 2.8,
            "minutes_remaining": 360,
            "status": "AVAILABLE",
            "safety_certification": "FSSAI certified food-grade byproduct from automated cold-press line."
        },
        {
            "listing_id": "CIRC-B-106",
            "food_name": "Raw Tomato Puree Concentrate (Surplus Batch)",
            "grade": "GRADE_B",
            "grade_label": "Grade B — Bulk Sauce Base",
            "destination_type": "SECONDARY_COMMERCIAL",
            "quantity_kg": 180.0,
            "estimated_meals": 600,
            "original_price_inr": 10800.0,
            "current_price_inr": 4320.0,
            "discount_pct": 60,
            "donor_name": "Doon Agri Food Processing Unit",
            "donor_location": "Selaqui Industrial Area, Dehradun",
            "distance_km": 14.2,
            "minutes_remaining": 240,
            "status": "AVAILABLE",
            "safety_certification": "Pasteurized at 85°C. Sealed stainless drums, pH 4.1."
        },

        # Grade C: Animal Shelter & Livestock Feed
        {
            "listing_id": "CIRC-C-201",
            "food_name": "Cooked Mixed Khichdi & Rice (Past Buffet Window)",
            "grade": "GRADE_C",
            "grade_label": "Grade C — Livestock / Animal Shelter",
            "destination_type": "ANIMAL_FEED",
            "quantity_kg": 110.0,
            "estimated_meals": 0,
            "original_price_inr": 4400.0,
            "current_price_inr": 440.0,
            "discount_pct": 90,
            "donor_name": "Grand Crystal Convention Hall",
            "donor_location": "South Extension II, New Delhi",
            "distance_km": 4.1,
            "minutes_remaining": 120,
            "status": "AVAILABLE",
            "safety_certification": "Tested free of spices/onions; verified safe for canine/bovine consumption."
        },
        {
            "listing_id": "CIRC-C-202",
            "food_name": "Surplus Rotis, Parathas & Phulkas",
            "grade": "GRADE_C",
            "grade_label": "Grade C — Gaushala Cattle Feed",
            "destination_type": "ANIMAL_FEED",
            "quantity_kg": 95.0,
            "estimated_meals": 0,
            "original_price_inr": 3800.0,
            "current_price_inr": 380.0,
            "discount_pct": 90,
            "donor_name": "Shri Krishna Palace Banquets",
            "donor_location": "Kaladhungi Road, Haldwani",
            "distance_km": 3.4,
            "minutes_remaining": 150,
            "status": "AVAILABLE",
            "safety_certification": "100% whole wheat, dry stored. Delivered to Haldwani Gaushala."
        },
        {
            "listing_id": "CIRC-C-203",
            "food_name": "Spent Malted Barley Mash from Microbrewery",
            "grade": "GRADE_C",
            "grade_label": "Grade C — High Protein Dairy Feed",
            "destination_type": "ANIMAL_FEED",
            "quantity_kg": 320.0,
            "estimated_meals": 0,
            "original_price_inr": 9600.0,
            "current_price_inr": 1200.0,
            "discount_pct": 87,
            "donor_name": "Gurgaon Cyber Hub Brewery",
            "donor_location": "DLF Cyber City, Gurugram",
            "distance_km": 7.2,
            "minutes_remaining": 180,
            "status": "AVAILABLE",
            "safety_certification": "High fiber (28%) and protein (24%). Moisture 72%, excellent for milk yield."
        },
        {
            "listing_id": "CIRC-C-204",
            "food_name": "Unharvested Outer Cabbage & Cauliflower Leaves",
            "grade": "GRADE_C",
            "grade_label": "Grade C — Goat & Sheep Forage",
            "destination_type": "ANIMAL_FEED",
            "quantity_kg": 210.0,
            "estimated_meals": 0,
            "original_price_inr": 2100.0,
            "current_price_inr": 210.0,
            "discount_pct": 90,
            "donor_name": "Haldwani Mandi Vegetable Yard",
            "donor_location": "Bareilly Road, Haldwani",
            "distance_km": 1.9,
            "minutes_remaining": 220,
            "status": "AVAILABLE",
            "safety_certification": "Fresh green foliage, pesticide-screened."
        },
        {
            "listing_id": "CIRC-C-205",
            "food_name": "Broken Basmati Rice Kernels & Husk",
            "grade": "GRADE_C",
            "grade_label": "Grade C — Poultry Feed Grain",
            "destination_type": "ANIMAL_FEED",
            "quantity_kg": 400.0,
            "estimated_meals": 0,
            "original_price_inr": 8000.0,
            "current_price_inr": 1600.0,
            "discount_pct": 80,
            "donor_name": "Rudrapur Modern Rice Mill Hub",
            "donor_location": "Sidcul Industrial Estate, Rudrapur",
            "distance_km": 28.0,
            "minutes_remaining": 600,
            "status": "AVAILABLE",
            "safety_certification": "Aflatoxin free, standard poultry ration grade."
        },

        # Grade D: Anaerobic Digesters / Biogas & Soil Composting
        {
            "listing_id": "CIRC-D-301",
            "food_name": "Kitchen Prep Trimmings, Peels & Plate Waste",
            "grade": "GRADE_D",
            "grade_label": "Grade D — Organic Waste Biogas Feedstock",
            "destination_type": "BIOGAS_COMPOST",
            "quantity_kg": 280.0,
            "estimated_meals": 0,
            "original_price_inr": 0.0,
            "current_price_inr": 0.0,
            "discount_pct": 100,
            "donor_name": "Aerocity Central Flight Kitchen",
            "donor_location": "Indira Gandhi International Airport Zone",
            "distance_km": 11.4,
            "minutes_remaining": 300,
            "status": "AVAILABLE",
            "safety_certification": "High volatile solids (82% VS). Optimized for anaerobic methane digesters."
        },
        {
            "listing_id": "CIRC-D-302",
            "food_name": "Temple & Wedding Floral Waste & Organic Greens",
            "grade": "GRADE_D",
            "grade_label": "Grade D — Vermicompost Substrate",
            "destination_type": "BIOGAS_COMPOST",
            "quantity_kg": 150.0,
            "estimated_meals": 0,
            "original_price_inr": 0.0,
            "current_price_inr": 0.0,
            "discount_pct": 100,
            "donor_name": "Chhatarpur Mandir Kitchen Complex",
            "donor_location": "Chhatarpur, New Delhi",
            "distance_km": 6.8,
            "minutes_remaining": 400,
            "status": "AVAILABLE",
            "safety_certification": "Rich in organic carbon and potassium. Free from non-biodegradable plastics."
        },
        {
            "listing_id": "CIRC-D-303",
            "food_name": "Kumaon Apple Processing Pomace & Skins",
            "grade": "GRADE_D",
            "grade_label": "Grade D — Orchard Soil Enrichment",
            "destination_type": "BIOGAS_COMPOST",
            "quantity_kg": 350.0,
            "estimated_meals": 0,
            "original_price_inr": 0.0,
            "current_price_inr": 0.0,
            "discount_pct": 100,
            "donor_name": "Himalayan Juice Processing Facility",
            "donor_location": "Kathgodam Industrial Area",
            "distance_km": 3.9,
            "minutes_remaining": 320,
            "status": "AVAILABLE",
            "safety_certification": "High moisture organic pomace, accelerating hot compost decomposition."
        },
        {
            "listing_id": "CIRC-D-304",
            "food_name": "Wholesale Mandi Organic Spoiled Vegetables",
            "grade": "GRADE_D",
            "grade_label": "Grade D — Municipal Biogas Biomass",
            "destination_type": "BIOGAS_COMPOST",
            "quantity_kg": 600.0,
            "estimated_meals": 0,
            "original_price_inr": 0.0,
            "current_price_inr": 0.0,
            "discount_pct": 100,
            "donor_name": "Azadpur Mandi Waste Management Terminal",
            "donor_location": "Azadpur, North Delhi",
            "distance_km": 16.0,
            "minutes_remaining": 480,
            "status": "AVAILABLE",
            "safety_certification": "Segregated organic mass ready for CNG generation bio-methanation plant."
        }
    ]

    @classmethod
    def get_marketplace(cls, db=None) -> CircularSummary:
        listings_dict = {item["listing_id"]: dict(item) for item in cls._LISTINGS}

        if db is not None:
            try:
                from backend.app.models.entities import FoodBatch, Organization
                batches = db.query(FoodBatch).join(Organization, FoodBatch.donor_id == Organization.id).all()
                now = datetime.datetime.utcnow()

                for b in batches:
                    donor = b.donor
                    if not donor:
                        continue
                    is_alt = b.status in ["ALTERNATIVE_PATHWAY", "EXPIRED", "REJECTED"]
                    name_lower = b.food_name.lower()

                    if is_alt or "spent" in name_lower or "trim" in name_lower or "peel" in name_lower or "waste" in name_lower or "pomace" in name_lower or "mandi" in name_lower:
                        if "spent" in name_lower or "bran" in name_lower or "husk" in name_lower or "gaushala" in name_lower or "animal" in name_lower:
                            grade = "GRADE_C"
                            grade_label = "Grade C — Animal Feed / Gaushala"
                            destination_type = "ANIMAL_FEED"
                            unit_price = 0.0
                            orig_price = 0.0
                            discount_pct = 100
                            safety = "High dietary fiber & digestible crude protein. FSSAI animal feed compliant."
                        elif "waste" in name_lower or "peel" in name_lower or "floral" in name_lower or "compost" in name_lower or "spoiled" in name_lower:
                            grade = "GRADE_D"
                            grade_label = "Grade D — Anaerobic Biogas & Composting"
                            destination_type = "BIOGAS_COMPOST"
                            unit_price = 0.0
                            orig_price = 0.0
                            discount_pct = 100
                            safety = "High organic volatile solids. Ideal for methane bio-digestion & vermiculture."
                        else:
                            grade = "GRADE_B"
                            grade_label = "Grade B — Commercial Surplus Discount"
                            destination_type = "SECONDARY_COMMERCIAL"
                            orig_price = float(b.estimated_meals * 50)
                            unit_price = float(b.estimated_meals * 20)
                            discount_pct = 60
                            safety = "Maintained in temperature-controlled holding. Re-heating / re-cooking required before consumption."

                        mins_remaining = 120
                        if b.rescue_deadline:
                            diff = (b.rescue_deadline - now).total_seconds() / 60
                            mins_remaining = max(15, int(diff))

                        qty_kg = round(b.estimated_meals * 0.35, 1)
                        if qty_kg <= 0:
                            qty_kg = 25.0

                        listings_dict[b.id] = {
                            "listing_id": b.id,
                            "food_name": b.food_name,
                            "grade": grade,
                            "grade_label": grade_label,
                            "destination_type": destination_type,
                            "quantity_kg": qty_kg,
                            "estimated_meals": b.estimated_meals,
                            "original_price_inr": orig_price,
                            "current_price_inr": unit_price,
                            "discount_pct": discount_pct,
                            "donor_name": donor.name,
                            "donor_location": f"{donor.address}, {donor.city}",
                            "distance_km": round(donor.service_radius_km * 0.5, 1),
                            "minutes_remaining": mins_remaining,
                            "status": "RESERVED" if b.status in ["MATCHED", "DISPATCHED", "DELIVERED"] else "AVAILABLE",
                            "safety_certification": safety
                        }
            except Exception as e:
                print(f"[CircularNetworkEngine] DB load error: {e}")

        listings = [CircularListing(**item) for item in listings_dict.values()]
        grade_a = sum(1 for l in listings if l.grade == "GRADE_A")
        grade_b = sum(1 for l in listings if l.grade == "GRADE_B")
        grade_c = sum(1 for l in listings if l.grade == "GRADE_C")
        grade_d = sum(1 for l in listings if l.grade == "GRADE_D")
        total_kg = sum(l.quantity_kg for l in listings)
        econ_value = sum(l.original_price_inr - l.current_price_inr for l in listings)

        return CircularSummary(
            total_active_listings=len(listings),
            grade_a_ngo_count=grade_a,
            grade_b_secondary_count=grade_b,
            grade_c_animal_count=grade_c,
            grade_d_biogas_count=grade_d,
            total_kg_diverted=total_kg,
            economic_value_recovered_inr=econ_value,
            listings=listings
        )

    @classmethod
    def claim_listing(cls, listing_id: str, buyer_name: str, buyer_type: str, db=None) -> CircularListing:
        if db is not None:
            try:
                from backend.app.models.entities import FoodBatch
                batch = db.query(FoodBatch).filter(FoodBatch.id == listing_id).first()
                if batch:
                    batch.status = "MATCHED"
                    db.commit()
                    return CircularListing(
                        listing_id=batch.id,
                        food_name=batch.food_name,
                        grade="GRADE_B",
                        grade_label="Grade B — Commercial Claimed",
                        destination_type=buyer_type,
                        quantity_kg=round(batch.estimated_meals * 0.35, 1),
                        estimated_meals=batch.estimated_meals,
                        original_price_inr=float(batch.estimated_meals * 50),
                        current_price_inr=float(batch.estimated_meals * 20),
                        discount_pct=60,
                        donor_name=batch.donor.name if batch.donor else "Verified Partner",
                        donor_location=f"{batch.donor.city}" if batch.donor else "Delhi NCR",
                        distance_km=4.5,
                        minutes_remaining=45,
                        status="RESERVED",
                        safety_certification="Claim verified. Secondary redistribution active."
                    )
            except Exception as err:
                print(f"[CircularNetworkEngine] DB claim error: {err}")

        for item in cls._LISTINGS:
            if item["listing_id"] == listing_id:
                item["status"] = "RESERVED"
                return CircularListing(**item)
        raise ValueError(f"Listing {listing_id} not found")
