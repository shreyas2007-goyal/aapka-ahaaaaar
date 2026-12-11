# 🏛️ AAPKA AAHAR (आपका आहार) — COMPLETE MASTER TECHNICAL & OPERATIONAL SPECIFICATION

> **Platform Mission**: *"Predict the surplus. Rescue it in time. • भूख मिटे, रिश्ते बने."*  
> **Platform Classification**: Real-Time AI-Powered B2B Food Rescue Logistics, Cold-Chain IoT Telemetry & Circular Redistribution Infrastructure  
> **Repository Root**: `d:\sih aapka aahar`  
> **Web Application**: [http://localhost:3000](http://localhost:3000) | **FastAPI Backend**: [http://localhost:8001/docs](http://localhost:8001/docs)

---

## 1. Executive Summary & Architecture Overview

Aapka Aahar is an end-to-end, high-velocity operational orchestration platform engineered to intercept edible surplus food from commercial banquets, wedding grounds, hotels, corporate cafeterias, and restaurants, routing it to hyperlocal shelters before microbiological spoilage occurs.

### 1.1. High-Level Architecture Diagram

```
                 DONOR / CATERER
          Web / Voice STT / Vision QC
                       │
                       ▼
          ┌─────────────────────────┐
          │ MULTIMODAL INTAKE GATE  │ (NLP Extractor / Vision Portioner)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │  AI SURPLUS PREDICTOR   │ (ML Overproduction Forecast)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │ 7-FACTOR MATCHING ENGINE│ (Weighted Multi-Criteria Decision Matrix)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │  ECR CONCENTRIC CASCADE │ (10-Min Escalation: 5km -> 10km -> 15km -> 20km)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │  CVRP ROUTE OPTIMIZER   │ (Capacitated Multi-Drop Logistics)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │  COURIER FLEET DISPATCH │ (EV Vans & Two-Wheelers)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │  SMART IOT CAMBRO PROBE │ (ESP32: Temp + Spoilage Gas + Weight + OLED)
          └────────────┬────────────┘
                       │
                       ▼
          ┌─────────────────────────┐
          │ DIGITAL FOOD PASSPORT   │ (Cryptographic QR Single-Use Handshake)
          └────────────┬────────────┘
                       │
        ┌──────────────┴──────────────┐
        ▼                             ▼
   [DELIVERED TO NGO]       [SPOILED / EXPIRED TRANSIT]
   • Beneficiary Feeding    • Diverted to FPU Solar Drying
   • 80G Tax CSR Receipt    • Biogas Methane Anaerobic Digestion
   • Scope 3 CO2e Offset    • Aerobic Organic Composting
```

---

## 2. Authentication & 4-Tier Persona Access Control (RBAC)

The application enforces a multi-tenant role-based access control (RBAC) structure. Users can switch personas in real-time to inspect domain-specific operations:

| Role Identifier | Persona Name | Permitted Capabilities & Views |
| :--- | :--- | :--- |
| **`ADMIN`** | **Central Command Tower Officer** | **Full Unrestricted Access (All 21 Modules)**: Master fleet map, 7-factor overrides, system dispatch, batch creation, FPU/Biogas rerouting, ESG audit, analytics, multi-region management. |
| **`DONOR`** | **Grand Milan Banquet & Lawns** | `Report Surplus`, `Vision QC Freshness Scan`, `AI Recipe Planner`, `Surplus Predictor`, `Banquet Event Registry`, `IoT Cambro Telemetry`, `ESG Tax Compliance`, `AI Copilot`. |
| **`RECEIVER`** | **Aahar Mitra Shelter / Jan Seva** | `Receiver Demand Portal`, `Wedding Clusters Cascade`, `Food Passport Verification`, `Circular Marketplace`, `AI Copilot`. |
| **`VOLUNTEER`** | **Rapid EV Courier (Thermal Van-04)** | `Courier Dispatch Route`, `CVRP Multi-Drop Navigation`, `Digital Food Passport QR Scanner`, `AI Copilot`. |

---

## 3. Comprehensive Feature Breakdown (All 21 Modules)

### 3.1. Executive Operations Command Center (`overview`)
* **Live GIS Fleet Map**: Custom Leaflet geospatial map rendering real-time vector paths, donor venues, receiver shelters, and active courier GPS beacons.
* **Regional Anchor Navigation**: Instant toggle between:
  * **Uttarakhand — Haldwani Corridor**
  * **Uttarakhand — Nainital**
  * **Delhi NCR Central Corridor**
  * **All-India National Grid**
* **Active Rescue Focus**: Live interactive card displaying current critical batches, meal volume, veg/non-veg classification, transit milestone, and pickup window timer.
* **Operational KPI Strip**: Real-time counters showing Active Rescues, Awaiting Pickup, Delivered Today, and Total Rescued Meals.

### 3.2. Master Rescue Batch Registry (`batches`)
* **State Pipeline Filtering**: Filter batches across full operational lifecycles: `ALL`, `REPORTED`, `MATCHED`, `ASSIGNED`, `PICKED_UP`, `DELIVERED`, and `CANCELLED`.
* **Deep-Dive Action Drawer**: One-click contextual transitions to Smart Matching, CVRP Route, Courier Dispatch, IoT Probe, Vision QC, and Food Passport QR.

### 3.3. Multimodal Surplus Intake Gateway (`report`)
* **Three Intake Modalities**:
  1. **Voice STT (Speech-to-Text)**: Donor speaks in Hindi or English (e.g., *"Aaj shaam 120 logon ka dal makhani aur pulao bacha hai"*).
  2. **Natural Language Text**: Unstructured text parsed via Groq / Llama-3.3-70B.
  3. **Photo Capture**: Visual chaffing dish recognition.
* **Structured Field Extraction**: Item list, estimated meal portions, dietary flag (Veg / Non-Veg), preparation timestamp, and shelf-life rating.
* **Human-in-the-Loop Confirmation**: Verified by donor before database commit.

### 3.4. Attendance Dropout & Surplus Predictor (`prediction`)
* **Machine Learning Model**: Gradient boosted regression model predicting catering surplus before events conclude.
* **Key Predictive Features**: Invited guest count, RSVP variance, event category (Wedding, Corporate, Reception), weather (temperature, rain), and day of week.
* **Proactive Courier Pre-Allocation**: Logistics teams receive advance notice to stage vehicles near high-surplus venues.

### 3.5. AI Recipe & Menu Trimming Planner (`planner`)
* **Upstream Waste Prevention**: Generates dynamic portion reductions and ingredient repurposing strategies for commercial chefs to minimize raw food surplus at the preparation stage.

### 3.6. Banquet & Corporate Event Registry (`events`)
* **Calendar Management**: Schedules wedding banquets, corporate conventions, and large gatherings 24 to 72 hours in advance.
* **Geofence Alerts**: Triggers automated readiness checks for regional volunteer courier fleets based on event size.

### 3.7. Computer Vision QC & Freshness Analyzer (`vision`)
* **Visual Quality Scoring**: Deep neural network evaluating surface sheen, color stability, sauce separation, and bacterial slime indicators.
* **Volumetric Portion Estimator**: Calculates fill percentage and approximate weight from standard catering vessel dimensions.

### 3.8. IoT Real-Time Telemetry & Cold-Chain Monitor (`iot`)
* **Hardware Station Telemetry**: Time-series telemetry tracking food temperature, volatile organic compounds (VOC), container mass, and Wi-Fi RSSI.
* **Thermal Safety Thresholds**:
  * **Hot-Holding Safe**: $>60^\circ\text{C}$
  * **Cold-Holding Safe**: $<5^\circ\text{C}$
  * **Microbial Danger Zone**: $5^\circ\text{C} \text{ to } 60^\circ\text{C}$ (starts urgent escalation clock).
* **Embedded Wokwi Hardware Simulator**: Circuit schematic, wiring guide, and 1-click simulator launch for hardware-free demonstrations.

### 3.9. Explainable 7-Factor Smart Matching Engine (`matching`)
* Multi-criteria ranking engine with knapsack multi-receiver allocation (detailed in Section 4).

### 3.10. Hyperlocal Wedding Clusters & Concentric Rings (`clusters`)
* Geofenced concentric distribution rings with automated 10-minute timeout escalation (detailed in Section 5).

### 3.11. CVRP Multi-Drop Route Optimization (`cvrp`)
* **Capacitated Vehicle Routing Problem with Time Windows (CVRPTW)**: Solves multi-pickup, multi-drop routing sequences that minimize thermal transit exposure and mileage.

### 3.12. Courier Fleet Dispatch Tracker (`dispatch`)
* **Driver Milestone Execution**: Status transitions: `AVAILABLE` $\rightarrow$ `EN_ROUTE_PICKUP` $\rightarrow$ `AT_VENUE` $\rightarrow$ `IN_TRANSIT` $\rightarrow$ `DELIVERED`.
* **Telemetry Monitoring**: Live speed, travel ETA, and insulated container conditions.

### 3.13. Receiver Demand & Food Reservation Portal (`receivers`)
* **Hyperlocal Shelter Directory**: Tracks live meal demand, daily capacity, dietary constraints (vegetarian only), and active reservations.
* **Demand Reservation**: Shelters lock meal claims dynamically to avoid over-allocation.

### 3.14. Digital Food Passport & Cryptographic Traceability (`passport`)
* **Single-Use Cryptographic QR Token**: Unique hash encoding batch ID, harvest time, thermal records, and courier identity.
* **Anti-Fraud Guard**: Tokens transition from `ACTIVE` $\rightarrow$ `PICKED_UP` $\rightarrow$ `CONSUMED`. Re-scanning an already delivered QR is immediately blocked and flagged as duplicate.

### 3.15. Food Processing Unit (FPU) & Secondary Processing (`fpu`)
* **Valorization of Moderate-Risk Surplus**: If food enters the moderate warning zone but remains microbiologically safe, it is diverted to decentralized FPU processing: solar dehydration, pureeing, or bakery shelf-life extension.

### 3.16. Circular Economy B2B Marketplace (`circular`)
* **Zero Landfill Guarantee**: Spoiled or expired food is sold or transferred to:
  * **Biogas Digesters**: Methane capture for renewable energy.
  * **Industrial Composting**: High-nitrogen agricultural compost.
  * **Animal Feed Processors**: Conversion to livestock feed.

### 3.17. Restaurant & Bulk Kitchen Channel (`restaurants`)
* **Retail Food Waste Prevention**: Daily post-lunch and post-dinner surplus bags with a **strict 2-hour holding clock** matched to micro-shelters within 0–5 km.

### 3.18. ESG & Sustainability Compliance Reporting (`esg`)
* **Environmental Impact Calculation**:
  * **CO2e Offset**: $2.5\text{ kg CO}_2\text{e avoided per kg food rescued}$.
  * **Water Footprint**: Thousands of liters conserved by preventing agricultural waste.
  * **Methane Diverted**: Landfill methane generation avoided.
* **CSR & Tax Certification**: Automated generation of FSSAI Section 80G tax receipts for participating corporate donors.

### 3.19. B2B Analytics & Operational Insights (`analytics`)
* Rescue velocity analytics, regional hunger heatmaps, volunteer response times, and donor reliability metrics.

### 3.20. Multichannel Enterprise Integrations (`integrations`)
* Webhooks for hotel ERPs (Oracle Micros, SAP), POS integrations, FSSAI compliance reporting, and 3PL courier fleets (Dunzo, Porter, Shadowfax).

### 3.21. Bilingual AI Copilot & WhatsApp Bot (`chatbot`)
* Intelligent Hindi & English AI chatbot providing real-time operational status, dispatch updates, and voice helpdesk guidance.

---

## 4. Deep-Dive: The 7-Factor Matching Engine & Algorithm

The matching engine (`backend/app/matching/engine.py`) scores candidate receivers using a weighted multi-criteria decision matrix:

$$\text{MatchScore} = \sum_{i=1}^{7} (W_i \times S_i)$$

| Factor | Weight ($W_i$) | Mathematical Scoring Formulation |
| :--- | :---: | :--- |
| **1. Demand Proximity** | **30%** | $\min\left(1.0, \frac{\text{BatchMeals}}{\text{ReceiverDemand}}\right) \times 100$ |
| **2. Distance Decay** | **20%** | $\max\left(0.0, 100.0 - \left(\frac{\text{Distance}_{\text{km}}}{12.0}\right) \times 80.0\right)$ |
| **3. Receiver Capacity** | **15%** | $\min\left(1.0, \frac{\text{ReceiverCapacity}}{\text{BatchMeals}}\right) \times 100$ |
| **4. Dietary Compatibility** | **15%** | $0\text{ pts if (Receiver Veg-Only AND Batch Non-Veg)}, \text{ else } 100\text{ pts}$ |
| **5. Rescue Urgency** | **10%** | $95\text{ pts if Batch is CRITICAL}, \text{ else } 85\text{ pts}$ |
| **6. Vehicle Logistics** | **5%** | $100\text{ pts if Receiver has vehicle/pickup available}, \text{ else } 50\text{ pts}$ |
| **7. Response Reliability** | **5%** | $\text{Historical Delivery Verification Score } (0.0 \text{ to } 1.0) \times 100$ |

### Multi-Receiver Knapsack Allocation Formula
When surplus volume exceeds a single shelter's intake capacity, the knapsack allocator portions the food across ranked candidate shelters:
* **Primary Recipient (Highest Score)**: Max capacity allocated (e.g., 50 meals).
* **Secondary Recipient (Second Ranked)**: Remainder allocated (e.g., 45 meals).
* **Emergency Buffer**: Retained for walk-in beneficiaries (e.g., 25 meals).

---

## 5. Deep-Dive: ECR & Concentric Ring Cascade Protocol

**ECR (Expedited Courier Routing)** is governed by the **Concentric Ring Escalation Protocol** (`backend/app/matching/cascade.py`):

```
       [DONOR VENUE]
             │
             ├── Ring 1 (0 – 5 km)   ──> 10-Min Exclusive Claim Window (Immediate Rapid Dispatch)
             ├── Ring 2 (5 – 10 km)  ──> Secondary Cascade (Low Thermal Risk)
             ├── Ring 3 (10 – 15 km) ──> Extended Cascade (Insulated Thermal Transport)
             └── Ring 4 (15 – 20 km) ──> Hard Safety Perimeter (High Thermal Risk)
                         │
                         └── > 20 km ──> DISQUALIFIED (Exceeds FSSAI 2-hr Cooked Food Window)
                                         Auto-diverted to FPU Solar Drying / Biogas Digester
```

### Time-Gated Escalation Rules:
1. **10-Minute Exclusive Reservation**: When surplus is verified, Ring 1 shelters receive an exclusive 10-minute claim notification.
2. **Automated Escalation**: If Ring 1 does not fully reserve the batch within 10 minutes, the remaining quantity automatically cascades to Ring 2, then Ring 3, and Ring 4.
3. **20.0 km Hard Safety Ceiling**: Urban transit is calibrated at an average speed of $22.0\text{ km/h}$. Cooked hot food cannot exceed a 2-hour transit ceiling without dangerous microbial multiplication. Any venue-to-receiver distance $>20\text{ km}$ is strictly disqualified from human consumption.

---

## 6. Deep-Dive: IoT Hardware Stack & Embedded Edge AI

### 6.1. Hardware Component Architecture

| Component | Hardware Specification | ESP32 GPIO | Functional Purpose |
| :--- | :--- | :--- | :--- |
| **Microcontroller** | ESP32 DevKit V1 (38-pin) | — | Dual-core 240MHz, Wi-Fi 802.11 b/g/n, FreeRTOS |
| **Digital Temperature Probe** | DS18B20 1-Wire Probe | `GPIO 4` | Core food thermal probe ($-55^\circ\text{C} \text{ to } +125^\circ\text{C}$), $\pm 0.5^\circ\text{C}$ accuracy |
| **Volatile Gas Sensor** | MQ-135 Gas Sensor | `GPIO 34` | Analog VOC gas detection: detects ammonia ($\text{NH}_3$), ethanol, and sulfide decomposition vapors |
| **Food Weight Scale** | HX711 + 50kg Load Cell | `DT: 18`, `SCK: 19` | 24-bit ADC measuring container mass; calibrated at $0.28\text{ kg/meal}$ |
| **On-Device Display** | SSD1306 OLED (128x64) | `SDA: 21`, `SCL: 22` | I2C dual-page live telemetry & Edge AI classification readout |
| **System Power LED** | 5mm Yellow LED | `GPIO 26` | Continuous ON indicates power & system health |
| **Safety Indicator LED** | 5mm Green LED | `GPIO 27` | Solid ON = SAFE; Blinking = MODERATE WARNING |
| **Critical Alert LED** | 5mm Red LED | `GPIO 14` | Solid ON = CRITICAL ALERT / Spoilage Danger |
| **Acoustic Warning Alarm** | Active Piezo Buzzer | `GPIO 12` | Frequency modulated chirp (Warning) or continuous alarm (Critical) |

### 6.2. Embedded Edge AI TinyML Engine (`edge_ai_model.h`)
* **Training Corpus**: 10,000 Indian catering event records + 690 cold-chain database logs (`historical_event_catering_10k.csv`).
* **Edge Classifier Accuracy**: **95.70%** (F1-score: **0.96**).
* **On-Chip Inference**: Runs locally on ESP32 in $<1.5\text{ ms}$ without requiring cloud access:

$$\text{SafeRemainingHours} = 11.0662 - 0.0209(T) - 0.0020(G) + 0.0029(W) - 0.0118(\text{Elapsed})$$

$$\text{QualityScorePct} = 177.5201 - 0.2369(T) - 0.0364(G) + 0.0340(W) - 0.1192(\text{Elapsed})$$

$$\text{EstimatedMeals} = \text{round}\left(\frac{W_{\text{kg}}}{0.28}\right)$$

### 6.3. Physical Actuator States

| State | Environmental Conditions | Physical Actuator Actions | Edge AI Output | Route Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **`SAFE`** | Temp: $>60^\circ\text{C}$ or $<5^\circ\text{C}$<br>Gas: $<2800\text{ ADC}$<br>Quality: $>80\%$ | • Yellow LED: **ON**<br>• Green LED: **ON**<br>• Red LED: **OFF**<br>• Buzzer: **OFF** | • Status: `SAFE`<br>• OLED: `AI: SAFE (92%)`<br>• Safe Window: $8.5\text{ hrs}$ | `"Standard Courier Route"` |
| **`MODERATE_WARN`** | Temp: $15\text{--}45^\circ\text{C}$ (Danger Zone)<br>Gas: $2800\text{--}3200\text{ ADC}$<br>Quality: $60\text{--}80\%$ | • Yellow LED: **ON**<br>• Green LED: **Blinking**<br>• Red LED: **OFF**<br>• Buzzer: **Warning Chirp** | • Status: `MODERATE_WARN`<br>• OLED: `AI: WARN (68%)`<br>• Safe Window: $3.5\text{ hrs}$ | `"Fast-Track Nearby NGO"` |
| **`CRITICAL_ALERT`** | Gas: $>3200\text{ ADC}$ or<br>Elapsed: $>4\text{ hours in Danger Zone}$<br>Quality: $<60\%$ | • Yellow LED: **ON**<br>• Green LED: **OFF**<br>• Red LED: **ON**<br>• Buzzer: **Continuous Alarm** | • Status: `CRITICAL_ALERT`<br>• OLED: `ALERT SPOILED!`<br>• Safe Window: $<0.5\text{ hrs}$ | `"Divert to FPU / Biogas"` |

---

## 7. Step-by-Step Food Rescue Lifecycle

```text
[Step 1: Surplus Intake]     ──> Donor submits details via Web, Voice STT, or Vision QC.
            │
[Step 2: AI Parsing]        ──> NLP extracts meal counts, perishability tier, and dietary flag.
            │
[Step 3: 7-Factor Matching] ──> Multi-criteria matrix ranks nearby candidate shelters.
            │
[Step 4: ECR Escalation]    ──> Ring 1 shelters receive 10-min reservation window. Cascades if unclaimed.
            │
[Step 5: Food Reservation]  ──> Shelter coordinator accepts; meal quantity is locked in database.
            │
[Step 6: CVRP Routing]      ──> Multi-drop delivery route is computed with temperature-first drop order.
            │
[Step 7: Courier Pickup]    ──> Volunteer arrives at donor venue; scans Digital Food Passport QR code.
            │
[Step 8: IoT Transit Guard] ──> ESP32 cambro logs live temperature & gas. Triggers buzzer if danger zone entered.
            │
[Step 9: Delivery Handshake]──> Shelter coordinator scans QR at delivery doorstep. Status locked to DELIVERED.
            │
[Step 10: ESG Audit]        ──> CO2e avoided is credited; 80G tax receipt is issued; telemetry is archived.
```

---

## 8. Directory & File Reference

| Module Area | Core Implementation Files |
| :--- | :--- |
| **Frontend UI (Next.js 14)** | [`frontend/app/page.tsx`](file:///d:/sih%20aapka%20aahar/frontend/app/page.tsx)<br>[`frontend/components/OperationsMap.tsx`](file:///d:/sih%20aapka%20aahar/frontend/components/OperationsMap.tsx)<br>[`frontend/components/BatchList.tsx`](file:///d:/sih%20aapka%20aahar/frontend/components/BatchList.tsx)<br>[`frontend/components/MatchingView.tsx`](file:///d:/sih%20aapka%20aahar/frontend/components/MatchingView.tsx)<br>[`frontend/components/Sidebar.tsx`](file:///d:/sih%20aapka%20aahar/frontend/components/Sidebar.tsx) |
| **Backend Core (FastAPI)** | [`backend/main.py`](file:///d:/sih%20aapka%20aahar/backend/main.py)<br>[`backend/app/api/`](file:///d:/sih%20aapka%20aahar/backend/app/api/) (22 REST Routers)<br>[`backend/app/database.py`](file:///d:/sih%20aapka%20aahar/backend/app/database.py)<br>[`backend/app/models/entities.py`](file:///d:/sih%20aapka%20aahar/backend/app/models/entities.py) |
| **Matching & ECR Cascade** | [`backend/app/matching/engine.py`](file:///d:/sih%20aapka%20aahar/backend/app/matching/engine.py)<br>[`backend/app/matching/cascade.py`](file:///d:/sih%20aapka%20aahar/backend/app/matching/cascade.py)<br>[`backend/app/matching/allocation.py`](file:///d:/sih%20aapka%20aahar/backend/app/matching/allocation.py) |
| **Routing Solver (CVRPTW)** | [`backend/app/routing/cvrp_solver.py`](file:///d:/sih%20aapka%20aahar/backend/app/routing/cvrp_solver.py) |
| **Digital Food Passport** | [`backend/app/safety/passport.py`](file:///d:/sih%20aapka%20aahar/backend/app/safety/passport.py) |
| **IoT Hardware & TinyML** | [`iot/wokwi/sketch.ino`](file:///d:/sih%20aapka%20aahar/iot/wokwi/sketch.ino)<br>[`iot/wokwi/edge_ai_model.h`](file:///d:/sih%20aapka%20aahar/iot/wokwi/edge_ai_model.h)<br>[`iot/wokwi/diagram.json`](file:///d:/sih%20aapka%20aahar/iot/wokwi/diagram.json)<br>[`iot/train_iot_edge_model.py`](file:///d:/sih%20aapka%20aahar/iot/train_iot_edge_model.py) |
| **Local Home Assistant Demo** | [`home-assistant-demo/docker-compose.yml`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/docker-compose.yml)<br>[`home-assistant-demo/README.md`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/README.md)<br>[`home-assistant-demo/scripts/demo-states.py`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/scripts/demo-states.py) |
| **1-Click Launchers** | [`start_all.bat`](file:///d:/sih%20aapka%20aahar/start_all.bat)<br>[`docker-start.bat`](file:///d:/sih%20aapka%20aahar/docker-start.bat)<br>[`setup_docker_environment.bat`](file:///d:/sih%20aapka%20aahar/setup_docker_environment.bat) |

---
*Document compiled and verified for the Aapka Aahar Platform repository.*
