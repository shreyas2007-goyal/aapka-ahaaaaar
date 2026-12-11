import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.entities import User, Organization
from backend.app.schemas.schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

DEMO_ACCOUNTS = {
    "ops@aapkaaahar.in": {
        "user_id": "usr-admin-01",
        "name": "Operations Commander",
        "role": "ADMIN",
        "org_id": "org-admin-00",
        "org_name": "Aapka Aahar Operations Tower (South Delhi)",
    },
    "banquet@crystalgrand.in": {
        "user_id": "usr-donor-01",
        "name": "Vikramaditya Singhania",
        "role": "DONOR",
        "org_id": "org-banquet-01",
        "org_name": "Grand Crystal Banquet & Convention",
    },
    "sunita@aaharmitra.org": {
        "user_id": "usr-rec-01",
        "name": "Sunita Deshmukh",
        "role": "RECEIVER",
        "org_id": "rec-ngo-01",
        "org_name": "Aahar Mitra Foundation (NGO A)",
    },
    "rahul.rescue@aahar.org": {
        "user_id": "usr-vol-01",
        "name": "Rahul Sharma",
        "role": "VOLUNTEER",
        "org_id": None,
        "org_name": "Rapid Volunteer Courier Fleet",
    },
}


@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    """
    Role-based authentication endpoint.
    Accepts email or role quick-token.
    """
    clean_email = req.email.strip().lower()

    # Check known demo accounts first
    if clean_email in DEMO_ACCOUNTS:
        acc = DEMO_ACCOUNTS[clean_email]
        token = f"tk-aahar-{secrets.token_hex(8)}"
        return LoginResponse(
            token=token,
            user_id=acc["user_id"],
            name=acc["name"],
            email=clean_email,
            role=acc["role"],
            organization_id=acc["org_id"],
            organization_name=acc["org_name"],
            message=f"Welcome back, {acc['name']}! Signed in as {acc['role']}."
        )

    # Check database users
    user = db.query(User).filter(User.email == clean_email).first()
    if user:
        org_name = user.organization.name if user.organization else None
        token = f"tk-aahar-{secrets.token_hex(8)}"
        return LoginResponse(
            token=token,
            user_id=user.id,
            name=user.name,
            email=user.email or clean_email,
            role=user.role,
            organization_id=user.organization_id,
            organization_name=org_name,
            message=f"Welcome back, {user.name}!"
        )

    # Fallback to role-based quick login if provided
    if req.role:
        role_upper = req.role.upper()
        for email, acc in DEMO_ACCOUNTS.items():
            if acc["role"] == role_upper:
                return LoginResponse(
                    token=f"tk-aahar-{secrets.token_hex(8)}",
                    user_id=acc["user_id"],
                    name=acc["name"],
                    email=email,
                    role=acc["role"],
                    organization_id=acc["org_id"],
                    organization_name=acc["org_name"],
                    message=f"Logged in as {acc['role']} ({acc['name']})."
                )

    raise HTTPException(status_code=401, detail="Invalid credentials. Use one of the 1-Click Judge Accounts.")


@router.get("/demo-users")
def get_demo_users():
    """Returns pre-configured demo user roles for 1-click login in the UI."""
    return [
        {
            "role": "ADMIN",
            "name": "Operations Commander",
            "email": "ops@aapkaaahar.in",
            "organization": "Aapka Aahar Operations Tower",
            "badge": "Full Logistics Control"
        },
        {
            "role": "DONOR",
            "name": "Vikramaditya Singhania",
            "email": "banquet@crystalgrand.in",
            "organization": "Grand Crystal Banquet & Convention",
            "badge": "Banquet Surplus Reporting"
        },
        {
            "role": "RECEIVER",
            "name": "Sunita Deshmukh",
            "email": "sunita@aaharmitra.org",
            "organization": "Aahar Mitra Foundation (NGO A)",
            "badge": "Shelter Demand Intake"
        },
        {
            "role": "VOLUNTEER",
            "name": "Rahul Sharma",
            "email": "rahul.rescue@aahar.org",
            "organization": "Rapid Courier Fleet",
            "badge": "Mobile Waypoint Navigation"
        }
    ]
