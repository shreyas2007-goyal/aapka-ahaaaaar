# Aapka Aahar — API Reference Specification

Base URL: `http://localhost:8000`  
Interactive Swagger Docs: `http://localhost:8000/docs`

---

## Surplus & Food Batches

### `GET /api/surplus`
Lists all active food rescue batches with real-time countdown telemetry.

### `GET /api/surplus/{batch_id}`
Returns details, timestamps, food items, and seconds remaining for a specific batch.

### `POST /api/surplus/confirm`
Converts verified AI extraction into a live operational batch (`FoodBatch`), triggers RescueClock, generates cryptographic `FoodPassport`, and starts IoT telemetry.

### `POST /api/surplus/quick`
Direct form-based surplus reporting for donors.

### `PATCH /api/surplus/{batch_id}/status`
Transitions batch state through the finite state machine (`REPORTED`, `UNDER_REVIEW`, `ELIGIBLE`, `MATCHING`, `MATCHED`, `DISPATCHED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`).

---

## AI & Computer Vision

### `POST /api/ai/extract`
Multilingual NLP extractor supporting Hindi, Hinglish, and English text.
- Returns structured JSON with items, meals, veg status, urgency, and confidence (0.00–1.00).

### `POST /api/ai/transcribe`
Simulated voice note STT pipeline returning normalized extraction.

### `POST /api/ai/vision`
Catering tray fullness estimation and portion detection with safety disclaimer.

---

## Prediction Engine

### `POST /api/prediction/forecast`
Compares Persistence Baseline vs XGBoost Hybrid model with uncertainty intervals and recommended rescue alert trigger.

---

## Smart Matching & Allocation

### `GET /api/matching/{batch_id}`
Runs 7-factor explainable scoring engine and returns ranked candidate receivers with score breakdown and suggested multi-receiver allocation.

### `POST /api/matching/allocate`
Locks in portion allocation across receivers.

---

## Dispatch & Route Optimization

### `POST /api/dispatch`
Assigns volunteer, generates sequential route waypoints, and initiates dispatch.

### `PATCH /api/dispatch/{id}`
Volunteer status progression (`ACCEPT`, `ARRIVED_PICKUP`, `CONFIRM_PICKUP`, `CONFIRM_DELIVERY`).

---

## Food Passport & QR Traceability

### `GET /api/food-passport/{token}`
Returns digital certificate, chain of custody timeline, and batch history.

### `POST /api/food-passport/scan`
Validates single-use QR scans for pickup and delivery. Prevents reuse post-delivery.

---

## IoT Temperature Telemetry

### `GET /api/iot/{batch_id}`
Returns time-series probe temperatures (`DS18B20`) with hot-holding safe zone analysis.

### `POST /api/iot/temperature`
Simulates telemetry ingest from Smart IoT device.

---

## Operations & Analytics

### `GET /api/analytics`
Returns calculated operational KPIs (meals rescued, success rate, avg pickup/delivery times, waste avoided).

### `GET /api/analytics/audit`
Returns immutable operational event audit log.

---

## Demo Automation

### `POST /api/demo/run`
Executes complete 10-step judging scenario in real database state.

### `POST /api/demo/reset`
Resets system back to clean baseline state.

---

## Authentication & Access Control

### `POST /api/auth/login`
Authenticates user by email or quick role selection. Returns session token, role, and organization affiliation.

### `GET /api/auth/demo-users`
Returns the 4 pre-configured 1-click accounts for Hackathon Judges (Admin, Donor, Receiver, Volunteer).

---

## AaharBot Conversational Operations

### `POST /api/chat`
Conversational operations endpoint supporting Hindi, Hinglish, and English for:
- Conversational surplus intake with inline confirmation cards
- Live batch lifecycle status inquiries
- Real-time impact metrics queries
- 1-click rescue demo execution via chat commands

