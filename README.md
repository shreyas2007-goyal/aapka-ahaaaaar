# AAPKA AAHAR (आपका आहार)

> **Predict the surplus. Rescue it in time.**

Aapka Aahar is an **AI-assisted real-time food surplus prediction, intelligent matching, multi-receiver allocation, dispatch, route optimization, QR traceability, and food-rescue coordination platform**.

---

## The Operational Problem

Food surplus often becomes visible only after it is already too late to coordinate its rescue efficiently. Traditional food donation systems rely on passive bulletin boards, manual phone calling, and uncoordinated volunteer searches.

Aapka Aahar transforms an unstructured surplus message into a structured, time-aware, multi-stop rescue operation before the rescue window closes.

```
REPORT → UNDERSTAND → VALIDATE → ESTIMATE → MATCH → ALLOCATE → DISPATCH → ROUTE → PICKUP → VERIFY → DELIVER → LEARN
```

---

## Core System Capabilities

1. **One-Message Food Rescue**:
   - Accepts voice notes, unstructured text, or Hindi/Hinglish phrasing (e.g. *"लगभग 80 लोगों का खाना बचा है, सब vegetarian है"*).
   - Extracts structured meal counts, dietary categories, urgency, and confidence scores.
   - Enforces human confirmation before database mutation.

2. **Surplus Prediction Engine**:
   - Compares Level 1 Persistence Baseline against Level 2 ML forecast based on banquet attendance dropouts, service duration, and menu buffers.

3. **Time-Aware RescueClock**:
   - Dynamic operational countdown prioritizing critical batches based on food preparation times and temperature telemetry.

4. **Explainable 7-Factor Smart Matching**:
   - Weighted multi-criteria scoring: Demand (30%), Distance (20%), Capacity (15%), Food compatibility (15%), Urgency (10%), Vehicle availability (5%), Reliability (5%).

5. **Multi-Receiver Knapsack Allocation**:
   - Intelligently portions large surplus (e.g. 80 meals) across multiple receivers (e.g. 50 meals to NGO A + 30 meals to Shelter B).

6. **Waypoint Route Optimization**:
   - Sequenced TSP routing with urban speed calibration, stop ETAs, and geographic coordinate mapping.

7. **Cryptographic QR Food Passport**:
   - Single-use digital passport tracking chain-of-custody, pickup signoff, and tamper-prevented delivery acceptance.

8. **Simulated Smart IoT Temperature Monitoring**:
   - Continuous DS18B20 digital temperature probe monitoring for hot-holding (>60°C) and cold-chain compliance.

---

## Quickstart & Local Setup

### Prerequisites
- Python 3.12+
- Node.js 18+ and npm

### 1. Backend Service (FastAPI)
```bash
# Navigate to repository root
py -m pip install fastapi uvicorn pydantic sqlalchemy python-multipart httpx pytest

# Start Backend Server (Port 8000)
py -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
Interactive Swagger API documentation will be available at: `http://localhost:8000/docs`.

### 2. Frontend Application (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Access the Operations Command Center at: `http://localhost:3000`.

### 3. Run Automated Tests
```bash
py -m pytest backend/tests
```

---

## Judging Demo Walkthrough

Judges can execute the complete end-to-end scenario by clicking **[RUN RESCUE DEMO]** in the top navigation bar or following the detailed step-by-step instructions in [docs/DEMO.md](docs/DEMO.md).

---

## Tech Stack

- **Backend**: Python 3.12, FastAPI, SQLAlchemy ORM, Pydantic v2, SQLite (PostgreSQL/PostGIS ready).
- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide React, Leaflet/MapLibre, Recharts.
- **Embedded IoT**: Arduino Uno & Raspberry Pi Gateway, DS18B20 OneWire temperature sensor (`iot/arduino/food_rescue_sensor.ino`).
- **Containerization**: Docker, Docker Compose (`docker-compose.yml`).
