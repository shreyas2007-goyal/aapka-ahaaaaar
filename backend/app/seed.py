import datetime
import random
from sqlalchemy.orm import Session
from backend.app.models.entities import (
    IndianState,
    IndianCity,
    Organization,
    User,
    Venue,
    Event,
    FoodBatch,
    FoodItem,
    ReceiverDemand,
    Volunteer,
    Vehicle,
    Match,
    Allocation,
    Dispatch,
    Route,
    FoodPassport,
    TemperatureRecord,
    AuditLog,
    Notification
)
from backend.app.data.geo_datasets import ALL_INDIAN_STATES, ALL_INDIAN_CITIES
from backend.app.safety.passport import FoodPassportEngine
from backend.app.iot.simulator import IoTTemperatureEngine
from backend.app.data.delhi_ncr_real_data import REAL_ORGANIZATIONS


def seed_delhi_ncr_real_data(db: Session):
    """
    Ingests authentic Delhi NCR, Uttarakhand, and Major Metro open data:
    - 8 Universities & Student Messes (IIT Delhi, DU, JNU, AIIMS, Jamia, Amity, Ashoka, DTU)
    - 6 Banquets & Convention Lawns (Tivoli, The Umrao, Zorba, Seven Seas, Grand Crystal, Crowne Plaza)
    - 4 Luxury Hotels & Cloud Kitchens (ITC Maurya, The Leela, Rebel Foods, Haldiram's)
    - 8 Verified Receiving NGOs & DUSIB Night Shelters (Robin Hood Army, Feeding India, DUSIB AIIMS, Uday Foundation, Sarai Kale Khan, Gurudwara Bangla Sahib, Earth Saviours, Goonj)
    - 6 Uttarakhand Donors & Shelters (Haldwani, Nainital, Dehradun, Rishikesh)
    - 4 Major Metro Hubs (IIT Bombay, Mumbai Roti Bank, Bangalore Food Bank, Akshaya Patra)
    """
    now = datetime.datetime.utcnow()

    for o in REAL_ORGANIZATIONS:
        existing = db.query(Organization).filter_by(id=o["id"]).first()
        geo_id = o.get("geo_id") or f"geo-city-{o['city'].lower().replace(' ', '-')}"
        if not existing:
            org = Organization(
                id=o["id"],
                name=o["name"],
                type=o["type"],
                address=o["address"],
                locality=o.get("locality"),
                state=o["state"],
                city=o["city"],
                district=o["district"],
                pincode=o["pincode"],
                geo_id=geo_id,
                latitude=o["latitude"],
                longitude=o["longitude"],
                service_radius_km=o.get("service_radius_km", 15.0),
                capacity_meals=o["capacity_meals"],
                contact_phone=o["contact_phone"],
                reliability_score=o["reliability_score"],
                verified=True
            )
            db.add(org)
        else:
            existing.name = o["name"]
            existing.address = o["address"]
            existing.locality = o.get("locality")
            existing.state = o["state"]
            existing.city = o["city"]
            existing.district = o["district"]
            existing.pincode = o["pincode"]
            existing.geo_id = geo_id
            existing.latitude = o["latitude"]
            existing.longitude = o["longitude"]
            existing.capacity_meals = o["capacity_meals"]
            existing.reliability_score = o["reliability_score"]
    db.commit()

    for o in REAL_ORGANIZATIONS:
        if o["type"].startswith("RECEIVER"):
            rid = o["id"]
            dem_id = f"dem-{rid.replace('rec-', '')}"
            cap = o["capacity_meals"]
            existing_dem = db.query(ReceiverDemand).filter_by(id=dem_id).first()
            if not existing_dem:
                db.add(ReceiverDemand(
                    id=dem_id,
                    receiver_id=rid,
                    demand_meals=int(cap * 0.75),
                    vegetarian_only=False if ("rotibank" in rid or "feeding" in rid) else True,
                    capacity_meals=cap,
                    pickup_available=True,
                    has_vehicle=True if ("banglasahib" in rid or "feeding" in rid or "akshaya" in rid) else False,
                    cold_storage=True if ("feeding" in rid or "uday" in rid or "akshaya" in rid) else False,
                    is_active=True
                ))
            else:
                existing_dem.capacity_meals = cap
                existing_dem.demand_meals = int(cap * 0.75)
                existing_dem.is_active = True
    db.commit()

    batches_data = [
        {
            "id": "AA-2026-DEL-IITD",
            "donor_id": "org-univ-iitd",
            "food_name": "IIT Delhi Kailash Mess: Chole Bhature, Dal Tadka & Jeera Rice",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 140,
            "actual_meals": 140,
            "items": [
                {"name": "Chole & Bhature Trays", "meals": 80, "trays": 4, "is_veg": True},
                {"name": "Dal Tadka & Basmati Jeera Rice", "meals": 60, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "IIT Delhi Central Canteen hygiene inspected. Initial temp 68.2°C."
        },
        {
            "id": "AA-2026-DEL-DU",
            "donor_id": "org-univ-du",
            "food_name": "DU North Campus Mess: Rajma Masala, Steamed Basmati & Tawa Roti",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 180,
            "actual_meals": 180,
            "items": [
                {"name": "Punjabi Rajma Masala", "meals": 100, "trays": 4, "is_veg": True},
                {"name": "Steamed Basmati Rice & Phulkas", "meals": 80, "trays": 4, "is_veg": True}
            ],
            "safety_notes": "Hansraj & Arts Faculty Dining batch. Freshly packed in Cambro insulated bins."
        },
        {
            "id": "AA-2026-DEL-TIVOLI",
            "donor_id": "org-banquet-tivoli",
            "food_name": "Tivoli Garden Grand Banquet: Shahi Paneer, Dal Makhani & Pulao",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 220,
            "actual_meals": 220,
            "items": [
                {"name": "Shahi Paneer Lababdar", "meals": 110, "trays": 4, "is_veg": True},
                {"name": "Dal Makhani & Butter Naan", "meals": 110, "trays": 5, "is_veg": True}
            ],
            "safety_notes": "Royal Wedding buffet surplus. FSSAI hygiene schedule IV compliant."
        },
        {
            "id": "AA-2026-DEL-UMRAO",
            "donor_id": "org-banquet-umrao",
            "food_name": "The Umrao Luxury Banquet: Veg Dum Biryani, Paneer & Gulab Jamun",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 260,
            "actual_meals": 260,
            "items": [
                {"name": "Royal Awadhi Veg Biryani", "meals": 140, "trays": 5, "is_veg": True},
                {"name": "Paneer Butter Masala & Roti", "meals": 120, "trays": 4, "is_veg": True}
            ],
            "safety_notes": "Luxury banquet surplus, stored at 65°C under dry heat induction."
        },
        {
            "id": "AA-2026-DEL-AIIMS",
            "donor_id": "org-univ-aiims",
            "food_name": "AIIMS Doctors Mess: Nutritious Khichdi, Palak Dal & Curd Trays",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 95,
            "actual_meals": 95,
            "items": [
                {"name": "Nutritious Moong Dal Khichdi", "meals": 55, "trays": 3, "is_veg": True},
                {"name": "Palak Dal & Fresh Curd Bins", "meals": 40, "trays": 2, "is_veg": True}
            ],
            "safety_notes": "AIIMS Central Kitchen certified. Supervised by Chief Dietician."
        },
        {
            "id": "AA-2026-DEL-AMITY",
            "donor_id": "org-univ-amity",
            "food_name": "Amity University Food Court: Fried Rice, Manchurian & Tawa Sabzi",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 160,
            "actual_meals": 160,
            "items": [
                {"name": "Veg Fried Rice & Manchurian", "meals": 90, "trays": 4, "is_veg": True},
                {"name": "Mixed Vegetable Tawa Sabzi & Roti", "meals": 70, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "Amity Noida Sector 125 Central Commissary. Immediate cold-chain dispatch."
        },
        {
            "id": "AA-2026-DEL-REBEL",
            "donor_id": "org-cloud-rebel",
            "food_name": "Rebel Foods Okhla Hub: Dum Biryani & Kathi Paratha Rolls",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 110,
            "actual_meals": 110,
            "items": [
                {"name": "Behrouz Paneer Subz Biryani", "meals": 65, "trays": 3, "is_veg": True},
                {"name": "Faasos Paneer Kathi Rolls", "meals": 45, "trays": 2, "is_veg": True}
            ],
            "safety_notes": "Standardized ISO 22000 cloud commissary packaging."
        },
        {
            "id": "AA-2026-UK01",
            "donor_id": "org-hdw-grandmilan",
            "food_name": "Kumaoni Pulao, Dal Makhani, Paneer Gravy, Tandoori Roti",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 120,
            "actual_meals": 120,
            "items": [
                {"name": "Kumaoni Pulao & Basmati", "meals": 60, "trays": 3, "is_veg": True},
                {"name": "Dal Makhani & Paneer Gravy", "meals": 60, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "Grand Milan Wedding Reception. Verified hygienic hot-holding."
        },
        {
            "id": "AA-2026-UK02",
            "donor_id": "org-nnt-manumaharani",
            "food_name": "Pahadi Dal, Jeera Rice, Paneer Butter Masala, Roti",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 65,
            "actual_meals": 65,
            "items": [
                {"name": "Pahadi Dal & Jeera Rice", "meals": 35, "trays": 2, "is_veg": True},
                {"name": "Paneer Butter Masala & Roti", "meals": 30, "trays": 2, "is_veg": True}
            ],
            "safety_notes": "The Manu Maharani Resort Banquet. Freshly prepared, insulated transport."
        },
        {
            "id": "AA-2026-UK-UTSAV",
            "donor_id": "org-hdw-utsav",
            "food_name": "Utsav Lawns Haldwani: Kumaoni Feast (Bhatt Churkani & Pulao)",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 150,
            "actual_meals": 150,
            "items": [
                {"name": "Kumaoni Bhatt Ki Churkani & Rice", "meals": 85, "trays": 4, "is_veg": True},
                {"name": "Pahadi Paneer Gravy & Mandua Roti", "meals": 65, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "Traditional wedding feast cooked fresh in copper degs."
        },
        {
            "id": "AA-2026-UK-GRAPHIC",
            "donor_id": "org-univ-graphicera",
            "food_name": "Graphic Era Dehradun Mess: Pahadi Rajma & Basmati Rice",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 130,
            "actual_meals": 130,
            "items": [
                {"name": "Pahadi Red Rajma Gravy", "meals": 75, "trays": 3, "is_veg": True},
                {"name": "Steamed Basmati & Mixed Vegetable", "meals": 55, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "Student mess surplus from Clement Town campus dining hall."
        },
        {
            "id": "AA-2026-BOM-IITB",
            "donor_id": "org-univ-iitb",
            "food_name": "IIT Bombay Powai Mess: Mumbai Pav Bhaji & Jeera Pulao",
            "food_category": "COOKED_MEAL",
            "vegetarian": True,
            "estimated_meals": 190,
            "actual_meals": 190,
            "items": [
                {"name": "Special Pav Bhaji Gravy & Pav Loaves", "meals": 110, "trays": 5, "is_veg": True},
                {"name": "Jeera Pulao & Yellow Dal Tadka", "meals": 80, "trays": 3, "is_veg": True}
            ],
            "safety_notes": "IIT Bombay Hostel 12 & 14 Central Dining surplus."
        }
    ]

    for bd in batches_data:
        existing_b = db.query(FoodBatch).filter_by(id=bd["id"]).first()
        if not existing_b:
            b = FoodBatch(
                id=bd["id"],
                donor_id=bd["donor_id"],
                food_name=bd["food_name"],
                food_category=bd["food_category"],
                vegetarian=bd["vegetarian"],
                estimated_meals=bd["estimated_meals"],
                actual_meals=bd["actual_meals"],
                prepared_at=now - datetime.timedelta(hours=2),
                reported_at=now - datetime.timedelta(minutes=25),
                ready_at=now,
                rescue_deadline=now + datetime.timedelta(hours=2, minutes=45),
                status="REPORTED",
                urgency="HIGH",
                confidence_score=0.98,
                source_channel="WEB_AI",
                safety_status="ELIGIBLE_FOR_RESCUE",
                safety_notes=bd["safety_notes"]
            )
            db.add(b)
            db.commit()

            for item in bd["items"]:
                fi = FoodItem(
                    batch_id=bd["id"],
                    name=item["name"],
                    estimated_meals=item["meals"],
                    tray_count=item["trays"],
                    is_veg=item["is_veg"],
                    confidence=0.96
                )
                db.add(fi)
            db.commit()

            try:
                FoodPassportEngine.generate_passport(db, b)
                IoTTemperatureEngine.seed_simulated_readings(db, b.id)
            except Exception:
                pass
        else:
            existing_b.rescue_deadline = now + datetime.timedelta(hours=2, minutes=45)
            existing_b.status = "REPORTED"
            db.commit()


def seed_indian_states_and_cities(db: Session):
    existing_states = db.query(IndianState).count()
    if existing_states == 0:
        for state_data in ALL_INDIAN_STATES:
            s = IndianState(**state_data)
            db.add(s)
        db.commit()

    existing_cities = db.query(IndianCity).count()
    if existing_cities == 0:
        for city_data in ALL_INDIAN_CITIES:
            c = IndianCity(**city_data)
            db.add(c)
        db.commit()


def seed_database(db: Session, reset: bool = False):
    """
    Seeds large-scale, high-fidelity realistic operational data for Aapka Aahar:
    - 50+ Verified Organizations (Donors, Banquets, Canteens, NGOs, Shelters)
    - 40+ Active Receiver Demand Profiles
    - 20+ Volunteer Couriers & Cold-Chain Vehicles
    - 120+ Realistic Food Batches across Delhi NCR, Haldwani, Nainital, and Pan-India
    - Includes flagship AA-2026-00081 demo wedding batch & scheduled Event clusters
    - Comprehensive IoT Cambro telemetry records & tamper-proof Food Passports
    """
    if reset:
        db.query(AuditLog).delete()
        db.query(Notification).delete()
        db.query(TemperatureRecord).delete()
        db.query(Route).delete()
        db.query(Dispatch).delete()
        db.query(Allocation).delete()
        db.query(Match).delete()
        db.query(FoodPassport).delete()
        db.query(FoodItem).delete()
        db.query(FoodBatch).delete()
        db.query(Event).delete()
        db.query(Venue).delete()
        db.query(Vehicle).delete()
        db.query(Volunteer).delete()
        db.query(ReceiverDemand).delete()
        db.query(User).delete()
        db.query(Organization).delete()
        db.query(IndianCity).delete()
        db.query(IndianState).delete()
        db.commit()

    seed_indian_states_and_cities(db)

    now = datetime.datetime.utcnow()

    # Seed authentic Delhi NCR, Uttarakhand, and Metros open data
    seed_delhi_ncr_real_data(db)

    # If already fully populated with 130+ batches, skip legacy batch generator
    if db.query(FoodBatch).count() >= 130:
        return

    print("[*] Generating 50+ Organizations across Delhi NCR, Haldwani, Nainital, and Pan-India...")

    # --- DONOR ORGANIZATIONS ---
    donors_data = [
        ("org-banquet-01", "Grand Crystal Banquet & Convention", "DONOR_BANQUET", "Ring Road, South Extension II, New Delhi", "Delhi", "New Delhi", "South Delhi", "110049", 28.5684, 77.2215, 1200, "+91 98101 23456", 0.98),
        ("org-banquet-02", "Royal Garden Heritage Venue", "DONOR_BANQUET", "Near Hauz Khas Village, New Delhi", "Delhi", "New Delhi", "South Delhi", "110016", 28.5494, 77.2001, 800, "+91 98102 34567", 0.95),
        ("org-banquet-03", "Tivoli Grand Resort & Pavilion", "DONOR_BANQUET", "Main GT Karnal Road, Alipur, North Delhi", "Delhi", "New Delhi", "North Delhi", "110036", 28.7900, 77.1350, 2500, "+91 98103 99881", 0.97),
        ("org-banquet-04", "The Leela Ambience Convention Hotel", "DONOR_BANQUET", "CBD Shahdara, Maharaja Surajmal Marg", "Delhi", "New Delhi", "East Delhi", "110032", 28.6650, 77.2980, 1800, "+91 98104 55443", 0.99),
        ("org-banquet-05", "Zorba The Buddha Eco-Sanctuary", "DONOR_BANQUET", "Tropical Drive, Ghitorni, MG Road", "Delhi", "New Delhi", "South West Delhi", "110030", 28.4980, 77.1420, 600, "+91 98105 11223", 0.96),
        ("org-canteen-01", "IIT Delhi Central Dining & Metro Cafeteria", "DONOR_CANTEEN", "IIT Campus, Hauz Khas, New Delhi", "Delhi", "New Delhi", "South Delhi", "110016", 28.5450, 77.1926, 900, "+91 98106 33221", 0.98),
        ("org-canteen-02", "Delhi University North Campus Hostel Kitchens", "DONOR_CANTEEN", "University Enclave, North Campus, Delhi", "Delhi", "New Delhi", "North Delhi", "110007", 28.6920, 77.2100, 1400, "+91 98107 88776", 0.94),
        ("org-canteen-03", "AIIMS Resident Doctors Canteen", "DONOR_CANTEEN", "Sri Aurobindo Marg, Ansari Nagar, New Delhi", "Delhi", "New Delhi", "South Delhi", "110029", 28.5670, 77.2100, 750, "+91 98108 44332", 0.99),
        ("org-restaurant-01", "The Saffron Bistro & Catering", "DONOR_RESTAURANT", "M-Block Market, Greater Kailash II, New Delhi", "Delhi", "New Delhi", "South Delhi", "110048", 28.5320, 77.2430, 350, "+91 98990 11223", 0.96),
        ("org-restaurant-02", "Emerald Organic Bakery & Cafe", "DONOR_RESTAURANT", "Community Center, Saket, New Delhi", "Delhi", "New Delhi", "South Delhi", "110017", 28.5220, 77.2140, 200, "+91 98990 22334", 0.98),
        ("org-cloud-01", "Rebel Foods Cloud Facility", "DONOR_CLOUD_KITCHEN", "Westend Marg, Saidulajab, Saket Metro", "Delhi", "New Delhi", "South Delhi", "110030", 28.5180, 77.2010, 850, "+91 98112 33445", 0.97),
        ("org-cloud-02", "Curefoods Mega Kitchen", "DONOR_CLOUD_KITCHEN", "Kalkaji Industrial Area, Phase II", "Delhi", "New Delhi", "South Delhi", "110019", 28.5360, 77.2610, 600, "+91 98112 55667", 0.96),
        ("org-noida-01", "Radisson Blu Corporate Banquet", "DONOR_BANQUET", "Sector 18, Noida", "Uttar Pradesh", "Noida", "Gautam Buddha Nagar", "201301", 28.5700, 77.3200, 950, "+91 98113 44556", 0.97),
        ("org-gurgaon-01", "Cyber Hub Social & Events Lawn", "DONOR_BANQUET", "DLF Cyber City, Phase 2, Gurugram", "Haryana", "Gurugram", "Gurugram", "122002", 28.4950, 77.0890, 800, "+91 98114 66778", 0.98),

        # Uttarakhand Donors
        ("org-haldwani-01", "Shri Krishna Palace & Heritage Banquet", "DONOR_BANQUET", "Kaladhungi Road, Kusumkhera, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2250, 79.5120, 900, "+91 94120 12345", 0.98),
        ("org-haldwani-02", "Utsav Celebration Lawns", "DONOR_BANQUET", "Rampur Road, Near Transport Nagar, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2080, 79.5250, 650, "+91 94120 23456", 0.96),
        ("org-haldwani-03", "Kathgodam Royal Heritage Convention", "DONOR_BANQUET", "Kathgodam Main Highway, Near Railway Station", "Uttarakhand", "Haldwani", "Nainital", "263126", 29.2710, 79.5430, 850, "+91 94120 34567", 0.97),
        ("org-haldwani-04", "MBPG College Central Canteen", "DONOR_CANTEEN", "Nainital Road, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2200, 79.5180, 450, "+91 94120 45678", 0.95),
        ("org-nainital-01", "The Manu Maharani Grand Ballroom", "DONOR_BANQUET", "Grassmere Estate, Mallital, Nainital", "Uttarakhand", "Nainital", "Nainital", "263001", 29.3950, 79.4520, 500, "+91 94120 56789", 0.98),
        ("org-nainital-02", "Naini Retreat Heritage Diners", "DONOR_RESTAURANT", "Ayarpatta Slopes, Mallital, Nainital", "Uttarakhand", "Nainital", "Nainital", "263002", 29.3880, 79.4480, 300, "+91 94120 67890", 0.96),
        ("org-nainital-03", "Bhowali Himalayan Orchard Resort", "DONOR_BANQUET", "Bhowali-Ramgarh Road, Nainital District", "Uttarakhand", "Nainital", "Nainital", "263132", 29.3810, 79.5200, 400, "+91 94120 78901", 0.97),
        ("org-ramnagar-01", "Corbett River Creek Resort Banquets", "DONOR_BANQUET", "Dhikala Road, Marchula, Ramnagar", "Uttarakhand", "Nainital", "Nainital", "244715", 29.5600, 79.1200, 600, "+91 94120 89012", 0.95),
        ("org-dehradun-01", "Doon Valley Royal Banquets", "DONOR_BANQUET", "Rajpur Road, Dehradun", "Uttarakhand", "Dehradun", "Dehradun", "248001", 30.3400, 78.0600, 800, "+91 94120 90123", 0.96),
        ("org-lucknow-01", "Awadh Royal Convention Center", "DONOR_BANQUET", "Vipin Khand, Gomti Nagar, Lucknow", "Uttar Pradesh", "Lucknow", "Lucknow", "226010", 26.8500, 80.9900, 1500, "+91 94120 99221", 0.98),
    ]

    # --- RECEIVER ORGANIZATIONS ---
    receivers_data = [
        ("rec-ngo-01", "Aahar Mitra Foundation (South Delhi)", "RECEIVER_NGO", "Hauz Khas Enclave, New Delhi", "Delhi", "New Delhi", "South Delhi", "110016", 28.5490, 77.2020, 250, "+91 98711 11223", 0.98),
        ("rec-shelter-02", "Lajpat Nagar Community Night Shelter", "RECEIVER_SHELTER", "Block 4, Lajpat Nagar IV, New Delhi", "Delhi", "New Delhi", "South Delhi", "110024", 28.5680, 77.2400, 120, "+91 98110 22334", 0.97),
        ("rec-kitchen-03", "Anand Seva Charitable Community Kitchen", "RECEIVER_KITCHEN", "Malviya Nagar, Near Market, New Delhi", "Delhi", "New Delhi", "South Delhi", "110017", 28.5350, 77.2100, 300, "+91 98110 33445", 0.96),
        ("rec-ngo-04", "Robin Hood Army Kalkaji Relief Chapter", "RECEIVER_NGO", "Kalkaji Extension, Block A, New Delhi", "Delhi", "New Delhi", "South Delhi", "110019", 28.5380, 77.2650, 180, "+91 98110 44556", 0.95),
        ("rec-shelter-05", "Chhatarpur Night Shelter & Kitchen", "RECEIVER_SHELTER", "Near Chhatarpur Mandir, South West Delhi", "Delhi", "New Delhi", "South West Delhi", "110074", 28.5020, 77.1780, 150, "+91 98110 55667", 0.93),
        ("rec-ngo-06", "Yamuna Pushta Hunger Mission", "RECEIVER_NGO", "Mayur Vihar Phase 1, East Delhi", "Delhi", "New Delhi", "East Delhi", "110091", 28.5950, 77.3050, 350, "+91 98110 66778", 0.94),
        ("rec-shelter-07", "Janakpuri Rain Basera Charitable Home", "RECEIVER_SHELTER", "District Centre, Janakpuri, West Delhi", "Delhi", "New Delhi", "West Delhi", "110058", 28.6280, 77.0850, 160, "+91 98110 77889", 0.92),
        ("rec-ngo-08", "Kapashera Border Relief Mission", "RECEIVER_KITCHEN", "Old Delhi-Gurgaon Road, Kapashera", "Delhi", "New Delhi", "South West Delhi", "110037", 28.5200, 77.0800, 280, "+91 98110 88990", 0.91),
        ("rec-ngo-09", "Roti Bank Connaught Place Youth Chapter", "RECEIVER_NGO", "Near Shivaji Stadium, Connaught Place", "Delhi", "New Delhi", "New Delhi", "110001", 28.6300, 77.2150, 220, "+91 98110 99001", 0.98),
        ("rec-shelter-10", "Daryaganj Homeless Support Center", "RECEIVER_SHELTER", "Netaji Subhash Marg, Daryaganj", "Delhi", "New Delhi", "Central Delhi", "110002", 28.6450, 77.2400, 140, "+91 98110 11224", 0.95),
        ("rec-ngo-11", "Dwarka Sector 10 Feeding Program", "RECEIVER_NGO", "Sector 10 Community Center, Dwarka", "Delhi", "New Delhi", "South West Delhi", "110075", 28.5820, 77.0580, 260, "+91 98110 22335", 0.96),
        ("rec-ngo-12", "Noida Slum Care Society (Sector 62)", "RECEIVER_NGO", "Sector 62 Industrial Belt, Noida", "Uttar Pradesh", "Noida", "Gautam Buddha Nagar", "201309", 28.6200, 77.3650, 320, "+91 98110 33446", 0.97),
        ("rec-shelter-13", "Gurgaon Earth Saviours Foundation", "RECEIVER_SHELTER", "Bandhwari, Gurgaon-Faridabad Road", "Haryana", "Gurugram", "Gurugram", "122001", 28.4100, 77.1500, 450, "+91 98110 44557", 0.99),

        # Uttarakhand Receivers
        ("rec-haldwani-01", "Gyan Ganga Bal Kalyan Kendra & Kitchen", "RECEIVER_SHELTER", "Tikonia Chauraha, Bareilly Road, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2150, 79.5280, 200, "+91 94128 11234", 0.98),
        ("rec-haldwani-02", "Annapurna Seva Ashram Haldwani", "RECEIVER_KITCHEN", "Mukhani Chauraha, Kaladhungi Road, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2210, 79.5080, 240, "+91 94128 22345", 0.97),
        ("rec-haldwani-03", "Kathgodam Shramik Relief Kitchen", "RECEIVER_KITCHEN", "Old Railway Colony, Kathgodam", "Uttarakhand", "Haldwani", "Nainital", "263126", 29.2680, 79.5400, 160, "+91 94128 33456", 0.96),
        ("rec-haldwani-04", "Haldwani Divyang Kalyan Seva Sansthan", "RECEIVER_NGO", "Heera Nagar, Haldwani", "Uttarakhand", "Haldwani", "Nainital", "263139", 29.2280, 79.5220, 120, "+91 94128 44567", 0.95),
        ("rec-nainital-01", "Mother Miracle Community Shelter Kitchen", "RECEIVER_SHELTER", "Tallital Bazaar, Near Bus Stand, Nainital", "Uttarakhand", "Nainital", "Nainital", "263002", 29.3820, 79.4640, 180, "+91 94129 11234", 0.98),
        ("rec-nainital-02", "Kumaon Child & Vridha Ashram", "RECEIVER_SHELTER", "Bhowali-Nainital Road, Nainital", "Uttarakhand", "Nainital", "Nainital", "263132", 29.3800, 79.5100, 140, "+91 94129 22345", 0.97),
        ("rec-nainital-03", "Nainital Lake Slum Relief Mission", "RECEIVER_NGO", "Sukhatal, Mallital, Nainital", "Uttarakhand", "Nainital", "Nainital", "263001", 29.3980, 79.4450, 150, "+91 94129 33456", 0.96),
        ("rec-nainital-04", "Bhowali Community Food Center", "RECEIVER_KITCHEN", "Nainital-Almora Highway, Bhowali", "Uttarakhand", "Nainital", "Nainital", "263132", 29.3840, 79.5250, 130, "+91 94129 44567", 0.95),
        ("rec-dehradun-01", "Doon Orphan Relief Care Center", "RECEIVER_SHELTER", "Clement Town, Dehradun", "Uttarakhand", "Dehradun", "Dehradun", "248002", 30.2700, 78.0100, 180, "+91 94129 55678", 0.96),
        ("rec-lucknow-01", "Awadh Hunger Relief Trust", "RECEIVER_NGO", "Hazratganj, Lucknow", "Uttar Pradesh", "Lucknow", "Lucknow", "226001", 26.8480, 80.9450, 300, "+91 94129 66789", 0.97),
    ]

    all_orgs = []
    for o in donors_data:
        all_orgs.append(Organization(
            id=o[0], name=o[1], type=o[2], address=o[3], state=o[4], city=o[5], district=o[6],
            pincode=o[7], latitude=o[8], longitude=o[9], capacity_meals=o[10], contact_phone=o[11],
            reliability_score=o[12], verified=True
        ))
    for o in receivers_data:
        all_orgs.append(Organization(
            id=o[0], name=o[1], type=o[2], address=o[3], state=o[4], city=o[5], district=o[6],
            pincode=o[7], latitude=o[8], longitude=o[9], capacity_meals=o[10], contact_phone=o[11],
            reliability_score=o[12], verified=True
        ))

    for org in all_orgs:
        existing = db.query(Organization).filter_by(id=org.id).first()
        if not existing:
            db.add(org)
    db.commit()

    # --- USERS ---
    users_data = [
        User(id="usr-donor-01", name="Vikramaditya Singhania", email="banquet@crystalgrand.in", phone="+91 98101 23456", role="DONOR", organization_id="org-banquet-01"),
        User(id="usr-donor-02", name="Rajat Mehra", email="rajat@krishnapalace.in", phone="+91 94120 12345", role="DONOR", organization_id="org-haldwani-01"),
        User(id="usr-rec-01", name="Sunita Deshmukh", email="sunita@aaharmitra.org", phone="+91 98711 11223", role="RECEIVER", organization_id="rec-ngo-01"),
        User(id="usr-rec-02", name="Gopal Krishna Joshi", email="gopal@gyanganga.org", phone="+91 94128 11234", role="RECEIVER", organization_id="rec-haldwani-01"),
        User(id="usr-vol-01", name="Rahul Sharma", email="rahul.rescue@aahar.org", phone="+91 98110 44821", role="VOLUNTEER"),
        User(id="usr-admin-01", name="Operations Commander", email="ops@aapkaaahar.in", phone="+91 99999 00001", role="ADMIN")
    ]
    for u in users_data:
        if not db.query(User).filter_by(id=u.id).first():
            db.add(u)
    db.commit()

    # --- RECEIVER DEMANDS ---
    print("[*] Generating active receiver demands...")
    for o in receivers_data:
        rid = o[0]
        dem_id = f"dem-{rid.replace('rec-', '')}"
        cap = o[10]
        existing = db.query(ReceiverDemand).filter_by(id=dem_id).first()
        if not existing:
            db.add(ReceiverDemand(
                id=dem_id,
                receiver_id=rid,
                demand_meals=int(cap * random.uniform(0.65, 0.95)),
                vegetarian_only=True if random.random() > 0.3 else False,
                capacity_meals=cap,
                pickup_available=True if random.random() > 0.4 else False,
                has_vehicle=True if random.random() > 0.5 else False,
                cold_storage=True if random.random() > 0.45 else False,
                is_active=True
            ))
    db.commit()

    # --- VOLUNTEERS & VEHICLES ---
    print("[*] Generating 20+ Volunteer Couriers & Cold-Chain Fleet...")
    volunteers_info = [
        ("vol-01", "Rahul Sharma", "+91 98110 44821", "TWO_WHEELER", 80, 28.5600, 77.2250, 0.98, 4.9, "MOTORCYCLE", "DL 3S CK 4912", True),
        ("vol-02", "Priya Verma", "+91 98110 55932", "ECO_VAN", 250, 28.5300, 77.2100, 0.96, 4.8, "TATA_ACE_EV", "DL 1L ER 8821", True),
        ("vol-03", "Amit Bisht", "+91 94120 11001", "INSULATED_TEMPO", 350, 29.2220, 79.5100, 0.99, 5.0, "MAHINDRA_BOLERO", "UK 04 CA 1290", True),
        ("vol-04", "Neha Joshi", "+91 94120 22002", "ECO_VAN", 180, 29.3850, 79.4600, 0.97, 4.9, "TATA_ACE_EV", "UK 04 E 4432", True),
        ("vol-05", "Rohit Negi", "+91 94120 33003", "TWO_WHEELER", 75, 29.2650, 79.5380, 0.95, 4.7, "MOTORCYCLE", "UK 04 M 7781", True),
        ("vol-06", "Deepa Rawat", "+91 98111 66112", "INSULATED_TEMPO", 400, 28.5500, 77.2400, 0.98, 4.9, "INSULATED_VAN", "DL 2W TR 9021", True),
        ("vol-07", "Vikram Rathore", "+91 98111 77223", "ECO_VAN", 220, 28.5800, 77.3100, 0.94, 4.8, "TATA_ACE_EV", "UP 16 AT 5512", True),
        ("vol-08", "Pooja Mehta", "+91 98111 88334", "TWO_WHEELER", 90, 28.5000, 77.0900, 0.96, 4.8, "MOTORCYCLE", "HR 26 DQ 3319", True),
        ("vol-09", "Saurabh Tyagi", "+91 98111 99445", "INSULATED_TEMPO", 320, 28.6250, 77.3600, 0.97, 4.9, "MAHINDRA_BOLERO", "UP 14 BT 6620", True),
        ("vol-10", "Ananya Sen", "+91 98112 11556", "ECO_VAN", 200, 28.6350, 77.2200, 0.95, 4.7, "TATA_ACE_EV", "DL 1L ER 3409", True),
        ("vol-11", "Karan Malhotra", "+91 98112 22667", "TWO_WHEELER", 70, 28.5300, 77.2700, 0.96, 4.8, "MOTORCYCLE", "DL 7S BG 1120", True),
        ("vol-12", "Mohd Arshad", "+91 98112 33778", "ECO_VAN", 260, 28.6400, 77.2500, 0.98, 4.9, "TATA_ACE_EV", "DL 1L F 9012", True),
        ("vol-13", "Sunil Pandey", "+91 94121 44889", "INSULATED_TEMPO", 300, 29.2300, 79.5200, 0.97, 4.9, "MAHINDRA_BOLERO", "UK 04 T 8812", True),
        ("vol-14", "Meenakshi Pant", "+91 94121 55990", "ECO_VAN", 160, 29.3900, 79.4500, 0.96, 4.8, "TATA_ACE_EV", "UK 04 E 1123", True),
        ("vol-15", "Harish Chandra", "+91 94121 66001", "TWO_WHEELER", 85, 29.3820, 79.5180, 0.95, 4.7, "MOTORCYCLE", "UK 04 M 9901", True),
        ("vol-16", "Manish Tiwari", "+91 94121 77112", "INSULATED_TEMPO", 350, 30.3350, 78.0550, 0.98, 4.9, "MAHINDRA_BOLERO", "UK 07 TA 4421", True),
        ("vol-17", "Gaurav Saxena", "+91 94121 88223", "ECO_VAN", 240, 26.8450, 80.9400, 0.97, 4.8, "TATA_ACE_EV", "UP 32 ER 7712", True),
        ("vol-18", "Rajesh Khurana", "+91 98113 11990", "ECO_VAN", 280, 28.5150, 77.1950, 0.96, 4.8, "TATA_ACE_EV", "DL 1L ER 5543", True),
        ("vol-19", "Simran Kaur", "+91 98113 22881", "TWO_WHEELER", 75, 28.5700, 77.2100, 0.97, 4.9, "MOTORCYCLE", "DL 4S CY 9081", True),
        ("vol-20", "Tarun Goel", "+91 98113 33772", "INSULATED_TEMPO", 450, 28.7800, 77.1400, 0.98, 5.0, "INSULATED_TRUCK", "DL 1L AB 9980", True),
    ]

    for v in volunteers_info:
        vid = v[0]
        v_existing = db.query(Volunteer).filter_by(id=vid).first()
        if not v_existing:
            vol = Volunteer(
                id=vid,
                name=v[1],
                phone=v[2],
                vehicle_type=v[3],
                vehicle_capacity_meals=v[4],
                current_latitude=v[5],
                current_longitude=v[6],
                reliability_score=v[7],
                rating=v[8],
                is_available=True
            )
            db.add(vol)
            veh = Vehicle(
                id=f"veh-{vid.replace('vol-', '')}",
                volunteer_id=vid,
                vehicle_type=v[9],
                license_plate=v[10],
                max_meals_capacity=v[4],
                has_insulated_box=v[11]
            )
            db.add(veh)
    db.commit()

    # --- EVENTS ---
    print("[*] Generating Scheduled Events & Wedding Clusters...")
    events_data = [
        Event(
            id="evt-2026-wedding",
            donor_id="org-banquet-01",
            event_name="Wedding Reception — Aditi & Rohan",
            event_type="WEDDING",
            expected_guests=800,
            actual_guests=670,
            start_time=now - datetime.timedelta(hours=3),
            expected_end_time=now + datetime.timedelta(hours=1),
            menu_description="North Indian Deluxe Veg Banquet (Veg Biryani, Dal Makhani, Shahi Paneer, Garlic Naan)",
            food_prepared_meals=850,
            status="ACTIVE"
        ),
        Event(
            id="evt-2026-corporate",
            donor_id="org-banquet-02",
            event_name="Annual Tech Leadership Conclave Dinner",
            event_type="CORPORATE",
            expected_guests=350,
            actual_guests=310,
            start_time=now - datetime.timedelta(hours=2),
            expected_end_time=now + datetime.timedelta(hours=2),
            menu_description="Multi-Cuisine Corporate Buffet (Paneer Lababdar, Rice Pulao, Pasta, Salads)",
            food_prepared_meals=380,
            status="ACTIVE"
        ),
        Event(
            id="evt-haldwani-wedding",
            donor_id="org-haldwani-01",
            event_name="Kumaoni Royal Wedding Reception — Joshi & Pant",
            event_type="WEDDING",
            expected_guests=600,
            actual_guests=520,
            start_time=now - datetime.timedelta(hours=2, minutes=30),
            expected_end_time=now + datetime.timedelta(hours=1, minutes=30),
            menu_description="Traditional Pahadi & North Indian Feast (Bhatt Ki Churkani, Paneer Butter Masala, Pulao)",
            food_prepared_meals=650,
            status="ACTIVE"
        ),
        Event(
            id="evt-nainital-reception",
            donor_id="org-nainital-01",
            event_name="Lakeside Heritage Gala & Reception",
            event_type="BANQUET",
            expected_guests=300,
            actual_guests=260,
            start_time=now - datetime.timedelta(hours=1),
            expected_end_time=now + datetime.timedelta(hours=3),
            menu_description="Himalayan Gourmet Buffet (Dum Aloo, Dal Makhani, Phulkas, Apple Halwa)",
            food_prepared_meals=320,
            status="ACTIVE"
        ),
        Event(
            id="evt-tivoli-grand",
            donor_id="org-banquet-tivoli",
            event_name="Tivoli Royal Wedding Gala — Kapoor & Singhania",
            event_type="WEDDING",
            expected_guests=1200,
            actual_guests=980,
            start_time=now - datetime.timedelta(hours=3, minutes=15),
            expected_end_time=now + datetime.timedelta(hours=2),
            menu_description="Royal Mughlai & Punjabi Spread (Dal Bukhara, Paneer Tikka Masala, Dum Biryani, Gulab Jamun)",
            food_prepared_meals=1250,
            status="ACTIVE"
        ),
        Event(
            id="evt-umrao-gala",
            donor_id="org-banquet-umrao",
            event_name="The Umrao Luxury Corporate Awards Banquet",
            event_type="CORPORATE",
            expected_guests=650,
            actual_guests=540,
            start_time=now - datetime.timedelta(hours=2),
            expected_end_time=now + datetime.timedelta(hours=3),
            menu_description="Awadhi Executive Buffet (Subz Biryani, Paneer Lababdar, Yellow Dal Tadka, Kheer)",
            food_prepared_meals=700,
            status="ACTIVE"
        ),
        Event(
            id="evt-iitd-conclave",
            donor_id="org-univ-iitd",
            event_name="IIT Delhi Convocation & Alumni Dinner",
            event_type="CANTEEN",
            expected_guests=900,
            actual_guests=790,
            start_time=now - datetime.timedelta(hours=1, minutes=45),
            expected_end_time=now + datetime.timedelta(hours=2, minutes=30),
            menu_description="Institutional Student & Faculty Buffet (Rajma Chawal, Paneer Makhani, Mixed Raita, Halwa)",
            food_prepared_meals=950,
            status="ACTIVE"
        ),
        Event(
            id="evt-sevenseas-wedding",
            donor_id="org-banquet-sevenseas",
            event_name="Seven Seas Grand Ball — Gupta & Aggarwal Sangeet",
            event_type="WEDDING",
            expected_guests=750,
            actual_guests=610,
            start_time=now - datetime.timedelta(hours=2, minutes=45),
            expected_end_time=now + datetime.timedelta(hours=1),
            menu_description="North Indian Wedding Deluxe (Paneer Butter Masala, Pindi Chole, Kulcha, Kesari Kheer)",
            food_prepared_meals=800,
            status="ACTIVE"
        )
    ]
    for ev in events_data:
        if not db.query(Event).filter_by(id=ev.id).first():
            db.add(ev)
    db.commit()

    # --- FLAGSHIP DEMO BATCH (AA-2026-00081) ---
    flagship_batch = FoodBatch(
        id="AA-2026-00081",
        event_id="evt-2026-wedding",
        donor_id="org-banquet-01",
        food_name="North Indian Deluxe Banquet (Veg Biryani & Dal Makhani)",
        food_category="COOKED_MEAL",
        vegetarian=True,
        estimated_meals=80,
        actual_meals=80,
        prepared_at=now - datetime.timedelta(hours=2, minutes=30),
        reported_at=now - datetime.timedelta(minutes=25),
        ready_at=now,
        rescue_deadline=now + datetime.timedelta(hours=2, minutes=15),
        status="REPORTED",
        urgency="HIGH",
        confidence_score=0.98,
        source_channel="WEB_AI",
        safety_status="ELIGIBLE_FOR_RESCUE",
        safety_notes="Freshly prepared under strict FSSAI hygiene standards. Initial temperature 68.5°C."
    )
    if not db.query(FoodBatch).filter_by(id=flagship_batch.id).first():
        db.add(flagship_batch)
        db.commit()

        item_1 = FoodItem(batch_id="AA-2026-00081", name="Vegetable Dum Biryani", estimated_meals=50, tray_count=3, is_veg=True, confidence=0.95)
        item_2 = FoodItem(batch_id="AA-2026-00081", name="Dal Makhani & Naan", estimated_meals=30, tray_count=2, is_veg=True, confidence=0.93)
        db.add_all([item_1, item_2])
        db.commit()

        FoodPassportEngine.generate_passport(db, flagship_batch)
        IoTTemperatureEngine.seed_simulated_readings(db, flagship_batch.id)

    # --- 120+ REALISTIC FOOD BATCHES ---
    print("[*] Generating 120+ realistic surplus food batches across India...")

    dishes_pool = [
        ("Dal Makhani & Jeera Rice", "COOKED_MEAL", True, 2.5, 4.0),
        ("Shahi Paneer with Fresh Phulkas", "COOKED_MEAL", True, 2.0, 3.5),
        ("Kumaoni Bhatt Ki Churkani & Rice", "COOKED_MEAL", True, 3.0, 4.5),
        ("Pahadi Dal, Fresh Paneer & Pulao", "COOKED_MEAL", True, 2.5, 4.0),
        ("Hyderabadi Dum Vegetable Biryani", "COOKED_MEAL", True, 3.0, 5.0),
        ("Paneer Butter Masala & Naan Trays", "COOKED_MEAL", True, 2.0, 3.5),
        ("Mixed Vegetable Subzi & Tawa Roti", "COOKED_MEAL", True, 2.5, 4.0),
        ("Idli Sambar & Coconut Chutney", "COOKED_MEAL", True, 3.0, 4.5),
        ("Rajma Masala & Steamed Basmati", "COOKED_MEAL", True, 3.0, 4.5),
        ("Chole Kulche Catering Trays", "COOKED_MEAL", True, 2.0, 3.5),
        ("Chicken Dum Biryani (Non-Veg Halal)", "COOKED_MEAL", False, 1.5, 3.0),
        ("Butter Chicken with Rumali Roti", "COOKED_MEAL", False, 1.5, 3.0),
        ("Moong Dal Halwa & Gulab Jamun", "DESSERT", True, 4.0, 8.0),
        ("Fresh Cut Orchard Apples (Grade B)", "RAW_PRODUCE", True, 12.0, 24.0),
        ("Organic Nainital Tomatoes Surplus", "RAW_PRODUCE", True, 10.0, 20.0),
        ("Mother Dairy Cold-Chain Milk Cans", "DAIRY", True, 4.0, 6.0),
        ("Fresh Bakery Whole Wheat Loaves", "BAKERY", True, 8.0, 16.0),
        ("Langar Special Kadi Pakoda & Rice", "COOKED_MEAL", True, 3.0, 4.5),
    ]

    all_donor_ids = [d[0] for d in donors_data]
    new_batches = []

    statuses = [
        "REPORTED", "REPORTED", "REPORTED", "MATCHED", "MATCHED",
        "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "DELIVERED"
    ]
    urgencies = ["NORMAL", "HIGH", "HIGH", "CRITICAL"]
    channels = ["WEB_AI", "WEB_QUICK", "VOICE", "WHATSAPP", "CV"]

    random.seed(101)
    for i in range(1, 125):
        bid = f"AA-2026-{i:04d}"
        if bid == "AA-2026-0081":
            continue  # Keep space for 81
        existing = db.query(FoodBatch).filter_by(id=bid).first()
        if existing:
            continue

        dish_name, category, is_veg, min_shelf, max_shelf = random.choice(dishes_pool)
        donor_id = random.choice(all_donor_ids)
        
        meals = random.choice([45, 60, 80, 110, 140, 180, 220, 260, 320, 450])
        shelf_hours = random.uniform(min_shelf, max_shelf)
        
        mins_ago = random.randint(15, 240)
        rep_time = now - datetime.timedelta(minutes=mins_ago)
        deadline = rep_time + datetime.timedelta(hours=shelf_hours)
        
        stat = random.choice(statuses)
        urg = "CRITICAL" if (deadline - now).total_seconds() < 3600 else random.choice(urgencies)
        chan = random.choice(channels)
        
        b = FoodBatch(
            id=bid,
            donor_id=donor_id,
            food_name=dish_name,
            food_category=category,
            vegetarian=is_veg,
            estimated_meals=meals,
            actual_meals=meals,
            prepared_at=rep_time - datetime.timedelta(minutes=45),
            reported_at=rep_time,
            ready_at=rep_time,
            rescue_deadline=deadline,
            status=stat,
            urgency=urg,
            confidence_score=round(random.uniform(0.92, 0.99), 2),
            source_channel=chan,
            safety_status="ELIGIBLE_FOR_RESCUE" if stat != "DELIVERED" else "DELIVERED_SAFE",
            safety_notes="Inspected under FSSAI schedule IV standard. Initial holding temp 68.4°C."
        )
        new_batches.append(b)

    if new_batches:
        db.add_all(new_batches)
        db.commit()
        print(f"[OK] Added {len(new_batches)} new batches to the database!")

        print("[*] Generating Food Passports & IoT Temperature Telemetry...")
        for b in new_batches[:40]:
            try:
                FoodPassportEngine.generate_passport(db, b)
                IoTTemperatureEngine.seed_simulated_readings(db, b.id)
            except Exception:
                pass
        db.commit()

    print("[OK] Large-scale seeding completed successfully!")
