import { q, one, exec } from "./db";
import { round } from "./util";

const LISTINGS: any[] = [
  {
    listing_id: "CIRC-B-101",
    food_name: "Premium Basmati Pulao (Cooked 2h ago)",
    grade: "GRADE_B",
    grade_label: "Grade B — Commercial Fast-Rescue",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 65.0,
    estimated_meals: 232,
    original_price_inr: 6500.0,
    current_price_inr: 2600.0,
    discount_pct: 60,
    donor_name: "Royal Palm Banquets",
    donor_location: "Chattarpur Enclave, New Delhi",
    distance_km: 3.8,
    minutes_remaining: 75,
    status: "AVAILABLE",
    safety_certification: "Hot-held at 68°C. Microbially safe for re-serving within 90 mins.",
  },
  {
    listing_id: "CIRC-B-102",
    food_name: "Surplus Fresh Paneer Cubes (Raw Cold-Chain)",
    grade: "GRADE_B",
    grade_label: "Grade B — Bulk Ingredient Surplus",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 40.0,
    estimated_meals: 180,
    original_price_inr: 12000.0,
    current_price_inr: 6000.0,
    discount_pct: 50,
    donor_name: "Delhi Milk Processing Hub Line 3",
    donor_location: "Okhla Phase II, New Delhi",
    distance_km: 6.2,
    minutes_remaining: 180,
    status: "AVAILABLE",
    safety_certification: "Kept at 3.5°C cold chain. Ideal for restaurant gravy base prep.",
  },
  {
    listing_id: "CIRC-B-103",
    food_name: "B Grade Himalayan Royal Delicious Apples",
    grade: "GRADE_B",
    grade_label: "Grade B — Secondary Fruit Market",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 250.0,
    estimated_meals: 850,
    original_price_inr: 25000.0,
    current_price_inr: 9500.0,
    discount_pct: 62,
    donor_name: "Ramgarh Fruit Growers Cooperative",
    donor_location: "Bhowali-Ramgarh Belt, Nainital",
    distance_km: 8.5,
    minutes_remaining: 480,
    status: "AVAILABLE",
    safety_certification: "Slight cosmetic skin blemishes, 100% sound pulp. Perfect for jam/puree.",
  },
  {
    listing_id: "CIRC-B-104",
    food_name: "Overstocked Whole Wheat Artisan Loaves",
    grade: "GRADE_B",
    grade_label: "Grade B — Bakery Clearance",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 55.0,
    estimated_meals: 220,
    original_price_inr: 8250.0,
    current_price_inr: 2475.0,
    discount_pct: 70,
    donor_name: "Emerald Organic Bakery",
    donor_location: "Community Center, Saket, New Delhi",
    distance_km: 4.6,
    minutes_remaining: 110,
    status: "AVAILABLE",
    safety_certification: "Baked this morning, 0 preservatives. Excellent for croutons & breadcrumbs.",
  },
  {
    listing_id: "CIRC-B-105",
    food_name: "Cold-Pressed Mustard Oil Cake & Flour Meal",
    grade: "GRADE_B",
    grade_label: "Grade B — Food Processing Surplus",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 140.0,
    estimated_meals: 0,
    original_price_inr: 7000.0,
    current_price_inr: 3150.0,
    discount_pct: 55,
    donor_name: "Haldwani Agro Oil Processors",
    donor_location: "Transport Nagar, Haldwani",
    distance_km: 2.8,
    minutes_remaining: 360,
    status: "AVAILABLE",
    safety_certification: "FSSAI certified food-grade byproduct from automated cold-press line.",
  },
  {
    listing_id: "CIRC-B-106",
    food_name: "Raw Tomato Puree Concentrate (Surplus Batch)",
    grade: "GRADE_B",
    grade_label: "Grade B — Bulk Sauce Base",
    destination_type: "SECONDARY_COMMERCIAL",
    quantity_kg: 180.0,
    estimated_meals: 600,
    original_price_inr: 10800.0,
    current_price_inr: 4320.0,
    discount_pct: 60,
    donor_name: "Doon Agri Food Processing Unit",
    donor_location: "Selaqui Industrial Area, Dehradun",
    distance_km: 14.2,
    minutes_remaining: 240,
    status: "AVAILABLE",
    safety_certification: "Pasteurized at 85°C. Sealed stainless drums, pH 4.1.",
  },
  {
    listing_id: "CIRC-C-201",
    food_name: "Cooked Mixed Khichdi & Rice (Past Buffet Window)",
    grade: "GRADE_C",
    grade_label: "Grade C — Livestock / Animal Shelter",
    destination_type: "ANIMAL_FEED",
    quantity_kg: 110.0,
    estimated_meals: 0,
    original_price_inr: 4400.0,
    current_price_inr: 440.0,
    discount_pct: 90,
    donor_name: "Grand Crystal Convention Hall",
    donor_location: "South Extension II, New Delhi",
    distance_km: 4.1,
    minutes_remaining: 120,
    status: "AVAILABLE",
    safety_certification: "Tested free of spices/onions; verified safe for canine/bovine consumption.",
  },
  {
    listing_id: "CIRC-C-202",
    food_name: "Surplus Rotis, Parathas & Phulkas",
    grade: "GRADE_C",
    grade_label: "Grade C — Gaushala Cattle Feed",
    destination_type: "ANIMAL_FEED",
    quantity_kg: 95.0,
    estimated_meals: 0,
    original_price_inr: 3800.0,
    current_price_inr: 380.0,
    discount_pct: 90,
    donor_name: "Shri Krishna Palace Banquets",
    donor_location: "Kaladhungi Road, Haldwani",
    distance_km: 3.4,
    minutes_remaining: 150,
    status: "AVAILABLE",
    safety_certification: "100% whole wheat, dry stored. Delivered to Haldwani Gaushala.",
  },
  {
    listing_id: "CIRC-C-203",
    food_name: "Spent Malted Barley Mash from Microbrewery",
    grade: "GRADE_C",
    grade_label: "Grade C — High Protein Dairy Feed",
    destination_type: "ANIMAL_FEED",
    quantity_kg: 320.0,
    estimated_meals: 0,
    original_price_inr: 9600.0,
    current_price_inr: 1200.0,
    discount_pct: 87,
    donor_name: "Gurgaon Cyber Hub Brewery",
    donor_location: "DLF Cyber City, Gurugram",
    distance_km: 7.2,
    minutes_remaining: 180,
    status: "AVAILABLE",
    safety_certification: "High fiber (28%) and protein (24%). Moisture 72%, excellent for milk yield.",
  },
  {
    listing_id: "CIRC-C-204",
    food_name: "Unharvested Outer Cabbage & Cauliflower Leaves",
    grade: "GRADE_C",
    grade_label: "Grade C — Goat & Sheep Forage",
    destination_type: "ANIMAL_FEED",
    quantity_kg: 210.0,
    estimated_meals: 0,
    original_price_inr: 2100.0,
    current_price_inr: 210.0,
    discount_pct: 90,
    donor_name: "Haldwani Mandi Vegetable Yard",
    donor_location: "Bareilly Road, Haldwani",
    distance_km: 1.9,
    minutes_remaining: 220,
    status: "AVAILABLE",
    safety_certification: "Fresh green foliage, pesticide-screened.",
  },
  {
    listing_id: "CIRC-C-205",
    food_name: "Broken Basmati Rice Kernels & Husk",
    grade: "GRADE_C",
    grade_label: "Grade C — Poultry Feed Grain",
    destination_type: "ANIMAL_FEED",
    quantity_kg: 400.0,
    estimated_meals: 0,
    original_price_inr: 8000.0,
    current_price_inr: 1600.0,
    discount_pct: 80,
    donor_name: "Rudrapur Modern Rice Mill Hub",
    donor_location: "Sidcul Industrial Estate, Rudrapur",
    distance_km: 28.0,
    minutes_remaining: 600,
    status: "AVAILABLE",
    safety_certification: "Aflatoxin free, standard poultry ration grade.",
  },
  {
    listing_id: "CIRC-D-301",
    food_name: "Kitchen Prep Trimmings, Peels & Plate Waste",
    grade: "GRADE_D",
    grade_label: "Grade D — Organic Waste Biogas Feedstock",
    destination_type: "BIOGAS_COMPOST",
    quantity_kg: 280.0,
    estimated_meals: 0,
    original_price_inr: 0.0,
    current_price_inr: 0.0,
    discount_pct: 100,
    donor_name: "Aerocity Central Flight Kitchen",
    donor_location: "Indira Gandhi International Airport Zone",
    distance_km: 11.4,
    minutes_remaining: 300,
    status: "AVAILABLE",
    safety_certification: "High volatile solids (82% VS). Optimized for anaerobic methane digesters.",
  },
  {
    listing_id: "CIRC-D-302",
    food_name: "Temple & Wedding Floral Waste & Organic Greens",
    grade: "GRADE_D",
    grade_label: "Grade D — Vermicompost Substrate",
    destination_type: "BIOGAS_COMPOST",
    quantity_kg: 150.0,
    estimated_meals: 0,
    original_price_inr: 0.0,
    current_price_inr: 0.0,
    discount_pct: 100,
    donor_name: "Chhatarpur Mandir Kitchen Complex",
    donor_location: "Chhatarpur, New Delhi",
    distance_km: 6.8,
    minutes_remaining: 400,
    status: "AVAILABLE",
    safety_certification: "Rich in organic carbon and potassium. Free from non-biodegradable plastics.",
  },
  {
    listing_id: "CIRC-D-303",
    food_name: "Kumaon Apple Processing Pomace & Skins",
    grade: "GRADE_D",
    grade_label: "Grade D — Orchard Soil Enrichment",
    destination_type: "BIOGAS_COMPOST",
    quantity_kg: 350.0,
    estimated_meals: 0,
    original_price_inr: 0.0,
    current_price_inr: 0.0,
    discount_pct: 100,
    donor_name: "Himalayan Juice Processing Facility",
    donor_location: "Kathgodam Industrial Area",
    distance_km: 3.9,
    minutes_remaining: 320,
    status: "AVAILABLE",
    safety_certification: "High moisture organic pomace, accelerating hot compost decomposition.",
  },
  {
    listing_id: "CIRC-D-304",
    food_name: "Wholesale Mandi Organic Spoiled Vegetables",
    grade: "GRADE_D",
    grade_label: "Grade D — Municipal Biogas Biomass",
    destination_type: "BIOGAS_COMPOST",
    quantity_kg: 600.0,
    estimated_meals: 0,
    original_price_inr: 0.0,
    current_price_inr: 0.0,
    discount_pct: 100,
    donor_name: "Azadpur Mandi Waste Management Terminal",
    donor_location: "Azadpur, North Delhi",
    distance_km: 16.0,
    minutes_remaining: 480,
    status: "AVAILABLE",
    safety_certification: "Segregated organic mass ready for CNG generation bio-methanation plant.",
  },
];

export async function getCircularMarketplace() {
  const listingsMap: Record<string, any> = {};
  for (const item of LISTINGS) {
    listingsMap[item.listing_id] = { ...item };
  }

  try {
    const rows = await q(
      `SELECT fb.*, o.name AS donor_name, o.address AS donor_address, o.city AS donor_city, o.service_radius_km
       FROM food_batches fb
       JOIN organizations o ON fb.donor_id = o.id`
    );
    const nowMs = Date.now();

    for (const b of rows) {
      const isAlt = b.status === "ALTERNATIVE_PATHWAY" || b.status === "EXPIRED" || b.status === "REJECTED";
      const nameLower = (b.food_name || "").toLowerCase();

      if (
        isAlt ||
        nameLower.includes("spent") ||
        nameLower.includes("trim") ||
        nameLower.includes("peel") ||
        nameLower.includes("waste") ||
        nameLower.includes("pomace") ||
        nameLower.includes("mandi")
      ) {
        let grade: string;
        let gradeLabel: string;
        let destinationType: string;
        let unitPrice: number;
        let origPrice: number;
        let discountPct: number;
        let safety: string;

        if (
          nameLower.includes("spent") ||
          nameLower.includes("bran") ||
          nameLower.includes("husk") ||
          nameLower.includes("gaushala") ||
          nameLower.includes("animal")
        ) {
          grade = "GRADE_C";
          gradeLabel = "Grade C — Animal Feed / Gaushala";
          destinationType = "ANIMAL_FEED";
          unitPrice = 0.0;
          origPrice = 0.0;
          discountPct = 100;
          safety = "High dietary fiber & digestible crude protein. FSSAI animal feed compliant.";
        } else if (
          nameLower.includes("waste") ||
          nameLower.includes("peel") ||
          nameLower.includes("floral") ||
          nameLower.includes("compost") ||
          nameLower.includes("spoiled")
        ) {
          grade = "GRADE_D";
          gradeLabel = "Grade D — Anaerobic Biogas & Composting";
          destinationType = "BIOGAS_COMPOST";
          unitPrice = 0.0;
          origPrice = 0.0;
          discountPct = 100;
          safety = "High organic volatile solids. Ideal for methane bio-digestion & vermiculture.";
        } else {
          grade = "GRADE_B";
          gradeLabel = "Grade B — Commercial Surplus Discount";
          destinationType = "SECONDARY_COMMERCIAL";
          origPrice = Number(b.estimated_meals * 50);
          unitPrice = Number(b.estimated_meals * 20);
          discountPct = 60;
          safety = "Maintained in temperature-controlled holding. Re-heating / re-cooking required before consumption.";
        }

        let minsRemaining = 120;
        if (b.rescue_deadline) {
          const diffMin = (new Date(b.rescue_deadline + "Z").getTime() - nowMs) / 60_000;
          minsRemaining = Math.max(15, Math.floor(diffMin));
        }

        let qtyKg = round(b.estimated_meals * 0.35, 1);
        if (qtyKg <= 0) qtyKg = 25.0;

        listingsMap[b.id] = {
          listing_id: b.id,
          food_name: b.food_name,
          grade,
          grade_label: gradeLabel,
          destination_type: destinationType,
          quantity_kg: qtyKg,
          estimated_meals: b.estimated_meals,
          original_price_inr: origPrice,
          current_price_inr: unitPrice,
          discount_pct: discountPct,
          donor_name: b.donor_name,
          donor_location: `${b.donor_address}, ${b.donor_city}`,
          distance_km: round((b.service_radius_km ?? 15.0) * 0.5, 1),
          minutes_remaining: minsRemaining,
          status: b.status === "MATCHED" || b.status === "DISPATCHED" || b.status === "DELIVERED" ? "RESERVED" : "AVAILABLE",
          safety_certification: safety,
        };
      }
    }
  } catch (e) {
    console.error("[CircularNetworkEngine] DB load error:", e);
  }

  const listings = Object.values(listingsMap);
  const gradeA = listings.filter((l) => l.grade === "GRADE_A").length;
  const gradeB = listings.filter((l) => l.grade === "GRADE_B").length;
  const gradeC = listings.filter((l) => l.grade === "GRADE_C").length;
  const gradeD = listings.filter((l) => l.grade === "GRADE_D").length;
  const totalKg = listings.reduce((s, l) => s + l.quantity_kg, 0);
  const econValue = listings.reduce((s, l) => s + (l.original_price_inr - l.current_price_inr), 0);

  return {
    total_active_listings: listings.length,
    grade_a_ngo_count: gradeA,
    grade_b_secondary_count: gradeB,
    grade_c_animal_count: gradeC,
    grade_d_biogas_count: gradeD,
    total_kg_diverted: totalKg,
    economic_value_recovered_inr: econValue,
    listings,
  };
}

export async function claimCircularListing(listingId: string, _buyerName: string, buyerType: string) {
  try {
    const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [listingId]);
    if (batch) {
      await exec(`UPDATE food_batches SET status = 'MATCHED' WHERE id = $1`, [batch.id]);
      const donor = await one(`SELECT * FROM organizations WHERE id = $1`, [batch.donor_id]);
      return {
        listing_id: batch.id,
        food_name: batch.food_name,
        grade: "GRADE_B",
        grade_label: "Grade B — Commercial Claimed",
        destination_type: buyerType,
        quantity_kg: round(batch.estimated_meals * 0.35, 1),
        estimated_meals: batch.estimated_meals,
        original_price_inr: Number(batch.estimated_meals * 50),
        current_price_inr: Number(batch.estimated_meals * 20),
        discount_pct: 60,
        donor_name: donor ? donor.name : "Verified Partner",
        donor_location: donor ? donor.city : "Delhi NCR",
        distance_km: 4.5,
        minutes_remaining: 45,
        status: "RESERVED",
        safety_certification: "Claim verified. Secondary redistribution active.",
      };
    }
  } catch (err) {
    console.error("[CircularNetworkEngine] DB claim error:", err);
  }

  for (const item of LISTINGS) {
    if (item.listing_id === listingId) {
      item.status = "RESERVED";
      return { ...item };
    }
  }
  throw new Error(`Listing ${listingId} not found`);
}
