from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.circular.circular_network import CircularNetworkEngine, CircularSummary, CircularListing

router = APIRouter(prefix="/api/circular", tags=["4-Tier Circular Redistribution & Secondary Marketplace"])


class ClaimListingRequest(BaseModel):
    listing_id: str
    buyer_name: str
    buyer_type: str  # COMMERCIAL_BUYER, ANIMAL_SHELTER, BIOGAS_OPERATOR


@router.get("/marketplace", response_model=CircularSummary)
def get_circular_marketplace(db: Session = Depends(get_db)):
    """
    Returns active circular economy listings categorized by Grade B (Secondary Commercial),
    Grade C (Animal Feed), and Grade D (Biogas / Composting) with dynamic discount countdowns.
    """
    return CircularNetworkEngine.get_marketplace(db=db)


@router.post("/claim", response_model=CircularListing)
def claim_circular_listing(req: ClaimListingRequest, db: Session = Depends(get_db)):
    """
    Allows a verified secondary commercial buyer, animal shelter, or biogas operator to claim
    a surplus batch with dynamic discount locking.
    """
    try:
        return CircularNetworkEngine.claim_listing(
            listing_id=req.listing_id,
            buyer_name=req.buyer_name,
            buyer_type=req.buyer_type,
            db=db
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
