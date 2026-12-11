import datetime
from sqlalchemy import text
from backend.app.database import engine, Base, SessionLocal
from backend.app.models.entities import IndianState, IndianCity, Organization, FoodBatch
from backend.app.seed import seed_uttarakhand_operations

from backend.app.data.geo_datasets import ALL_INDIAN_STATES, ALL_INDIAN_CITIES


def run_migration_and_seed():
    """
    Idempotent migration & population of all 28 States, 8 Union Territories (36 entities),
    and 45+ cities across India with rich focus on Uttarakhand.
    """
    print("Beginning migration and comprehensive pan-India database seeding...")

    with engine.connect() as conn:
        for col in ["state", "city", "district", "pincode"]:
            try:
                conn.execute(text("ALTER TABLE organizations ADD COLUMN " + col + " VARCHAR(100) DEFAULT 'Delhi'"))
                conn.commit()
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE venues ADD COLUMN " + col + " VARCHAR(100) DEFAULT 'Delhi'"))
                conn.commit()
            except Exception:
                pass

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Upsert or seed all 36 states and UTs
        for s_data in ALL_INDIAN_STATES:
            existing = db.query(IndianState).filter(IndianState.id == s_data["id"]).first()
            if existing:
                for k, v in s_data.items():
                    setattr(existing, k, v)
            else:
                db.add(IndianState(**s_data))
        db.commit()

        # Upsert or seed all cities
        for c_data in ALL_INDIAN_CITIES:
            existing_c = db.query(IndianCity).filter(IndianCity.id == c_data["id"]).first()
            if existing_c:
                for k, v in c_data.items():
                    setattr(existing_c, k, v)
            else:
                db.add(IndianCity(**c_data))
        db.commit()

        # Seed deep Uttarakhand ground-level organizations and batches
        seed_uttarakhand_operations(db)

        states_count = db.query(IndianState).count()
        cities_count = db.query(IndianCity).count()
        uk_cities = db.query(IndianCity).filter(IndianCity.state_id == "IN-UT").all()
        uk_orgs = db.query(Organization).filter(Organization.state == "Uttarakhand").all()
        uk_batches = db.query(FoodBatch).filter(FoodBatch.id.like("AA-2026-UK%")).all()

        print(f"\nSUCCESSFUL MIGRATION!")
        print(f"Total Indian States & Union Territories: {states_count} (Expected: 36)")
        print(f"Total Indian Cities Populated: {cities_count}")
        print(f"Uttarakhand Cities: {len(uk_cities)}")
        for uc in uk_cities:
            print(f"  - {uc.name} (District: {uc.district}, Tier: {uc.tier}, Elevation: {uc.elevation_meters}m)")
        print(f"Uttarakhand Organizations: {len(uk_orgs)}")
        print(f"Uttarakhand Active Batches: {len(uk_batches)}")

    finally:
        db.close()


if __name__ == "__main__":
    run_migration_and_seed()
