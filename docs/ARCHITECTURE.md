# Aapka Aahar — Architecture Overview

> **Predict the surplus. Rescue it in time.**

## 1. System Architecture

Aapka Aahar is engineered not merely as a food donation directory, but as an **intelligent real-time operational orchestration layer** for high-velocity food rescue.

```
                    DONOR
              Web / WhatsApp
           Text / Voice / Photo
                     │
                     ▼
            ┌─────────────────┐
            │ INTAKE SERVICE  │
            └────────┬────────┘
                     ▼
            ┌─────────────────┐
            │ AI EXTRACTION   │
            │ LLM / STT / CV  │
            └────────┬────────┘
                     ▼
            ┌─────────────────┐
            │ SCHEMA & RULES  │
            │   VALIDATION    │
            └────────┬────────┘
                     │
       ┌─────────────┼────────────┐
       ▼             ▼            ▼
  PREDICTION      RESCUE       DEMAND
    ENGINE        CLOCK        ENGINE
       │             │            │
       └─────────────┼────────────┘
                     ▼
            ┌─────────────────┐
            │ MATCHING ENGINE │ (7-Factor Scoring)
            └────────┬────────┘
                     ▼
            ┌─────────────────┐
            │ ALLOCATION      │ (Multi-Receiver Knapsack)
            └────────┬────────┘
                     ▼
            ┌─────────────────┐
            │ DISPATCH        │ (Volunteer Coordination)
            └────────┬────────┘
                     ▼
            ┌─────────────────┐
            │ ROUTE ENGINE    │ (Multi-stop Waypoint Routing)
            └────────┬────────┘
                     ▼
                 VOLUNTEER
                     │
                     ▼
              PICKUP (QR Scan)
                     │
                     ▼
             DELIVERY (QR Scan)
                     │
                     ▼
             QR FOOD PASSPORT (Single-Use Enforced)
                     │
                     ▼
            OPERATIONAL ANALYTICS
```

---

## 2. Core Architectural Principles

1. **AI Never Mutates Database Directly**:
   ```
   INPUT → AI/NLP/CV → STRUCTURED JSON → SCHEMA VALIDATION → BUSINESS RULES → HUMAN CONFIRMATION → DATABASE
   ```
2. **7-Factor Explainable Scoring**:
   Matching never relies on distance alone:
   - Demand Proximity: 30%
   - Distance & Travel Time: 20%
   - Receiver Capacity: 15%
   - Food Compatibility (Veg/Non-Veg): 15%
   - Rescue Urgency: 10%
   - Vehicle Availability: 5%
   - Receiver Reliability: 5%
3. **Multi-Receiver Knapsack Allocation**:
   A surplus of 80 meals from a single banquet hall is automatically portioned across multiple receivers (e.g. 50 meals to NGO A and 30 meals to Shelter B) respecting demand ceilings and vehicle limits.
4. **Time-Aware RescueClock**:
   Every batch receives dynamic countdown telemetry based on preparation timestamp, ambient temperature readings, and operational transport feasibility.
5. **Single-Use QR Food Passport**:
   Prevents double-delivery fraud and tampering through cryptographic tokens. Re-scanning an already-consumed token is actively blocked by the verification engine.
6. **Transparent Telemetry**:
   IoT hardware integration is simulated for prototype safety and explicitly labeled as `SIMULATED IOT DEVICE`. Computer Vision portions are explicitly tagged as `AI ESTIMATE (NON-CERTIFYING)`.
