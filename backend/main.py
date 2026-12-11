import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.database import engine, Base, SessionLocal
from backend.app.seed import seed_database
from backend.app.api import (
    surplus,
    ai,
    prediction,
    matching,
    dispatch,
    routes,
    passport,
    iot,
    analytics,
    demo,
    auth,
    chat,
    events,
    receivers,
    clusters,
    integrations,
    restaurants,
    vision_qc,
    fpu,
    circular,
    recipe_planner,
    cvrp_routes,
    esg,
    geo,
    ivr
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB schemas
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, reset=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Aapka Aahar — Operations Core API",
    description="Real-Time AI Food Rescue Orchestration Infrastructure",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(surplus.router)
app.include_router(ai.router)
app.include_router(prediction.router)
app.include_router(matching.router)
app.include_router(dispatch.router)
app.include_router(routes.router)
app.include_router(passport.router)
app.include_router(iot.router)
app.include_router(analytics.router)
app.include_router(demo.router)
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(events.router)
app.include_router(receivers.router)
app.include_router(clusters.router)
app.include_router(integrations.router)
app.include_router(restaurants.router)
app.include_router(vision_qc.router)
app.include_router(fpu.router)
app.include_router(circular.router)
app.include_router(recipe_planner.router)
app.include_router(cvrp_routes.router)
app.include_router(esg.router)
app.include_router(geo.router)
app.include_router(ivr.router)


@app.get("/")
def get_system_status():
    return {
        "system": "Aapka Aahar",
        "tagline": "Predict the surplus. Rescue it in time.",
        "status": "OPERATIONAL",
        "mode": "DEMO_READY",
        "version": "1.0.0",
        "city_anchor": "Delhi NCR / South Delhi Corridor",
        "docs_url": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
