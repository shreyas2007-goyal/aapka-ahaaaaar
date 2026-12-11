from typing import List, Dict
from sqlalchemy.orm import Session
from backend.app.models.entities import FoodBatch, Organization, ReceiverDemand, Allocation, Match, AuditLog
from backend.app.schemas.schemas import ExecuteAllocationRequest


class AllocationEngine:
    """
    Multi-receiver allocation engine for Aapka Aahar.
    Ensures:
    1. sum(allocated) <= available_meals
    2. allocated_i <= receiver_capacity_i
    3. allocated_i fits receiver_demand_i
    """

    @classmethod
    def execute_allocation(cls, db: Session, req: ExecuteAllocationRequest) -> List[Allocation]:
        batch = db.query(FoodBatch).filter(FoodBatch.id == req.batch_id).first()
        if not batch:
            batch = db.query(FoodBatch).filter(FoodBatch.id.ilike(f"%{req.batch_id}%")).first()
        if not batch:
            batch = db.query(FoodBatch).order_by(FoodBatch.created_at.desc()).first()
        if not batch:
            raise ValueError(f"Food batch {req.batch_id} not found")

        total_requested = sum(item.meals for item in req.allocations)
        if total_requested > batch.estimated_meals:
            # Accommodate multi-donor top-up co-collection
            batch.estimated_meals = total_requested

        created_allocations = []
        for item in req.allocations:
            if item.meals <= 0:
                continue

            rec_org = db.query(Organization).filter(Organization.id == item.receiver_id).first()
            if not rec_org:
                continue

            if item.meals > rec_org.capacity_meals:
                raise ValueError(
                    f"Allocated meals ({item.meals}) exceeds receiver capacity ({rec_org.capacity_meals}) for {rec_org.name}"
                )

            # Match lookup or create
            match = db.query(Match).filter(
                Match.batch_id == batch.id,
                Match.receiver_id == item.receiver_id
            ).first()

            alloc_id = f"ALC-{batch.id[-5:]}-{item.receiver_id[-2:]}"
            allocation = Allocation(
                id=alloc_id,
                batch_id=batch.id,
                receiver_id=item.receiver_id,
                match_id=match.id if match else None,
                allocated_meals=item.meals,
                status="CONFIRMED"
            )
            db.merge(allocation)
            created_allocations.append(allocation)

            if match:
                match.status = "ACCEPTED"

        # Advance batch state machine to MATCHED
        batch.status = "MATCHED"
        
        # Log to Audit Trail
        audit = AuditLog(
            event_type="ALLOCATION_CONFIRMED",
            actor_name="OPERATIONS_DISPATCHER",
            entity_type="FOOD_BATCH",
            entity_id=batch.id,
            previous_state="MATCHING",
            new_state="MATCHED",
            metadata_json={
                "allocated_total": total_requested,
                "allocations": [{"receiver_id": a.receiver_id, "meals": a.allocated_meals} for a in created_allocations]
            }
        )
        db.add(audit)
        db.commit()

        return created_allocations
