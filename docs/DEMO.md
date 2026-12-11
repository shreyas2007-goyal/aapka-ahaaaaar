# Aapka Aahar — Hackathon Judging Demo Script

This document details the exact, reproducible workflow for hackathon judges to verify the functional prototype.

---

## The Flagship 10-Step Rescue Scenario

The scenario is anchored in South Delhi (South Extension II to Lajpat Nagar & Saket):
- **Donor**: Grand Crystal Banquet & Convention
- **Event**: Wedding Reception of Aditi & Rohan (800 expected, 670 actual)
- **Surplus**: 80 vegetarian meals (Veg Biryani & Dal Makhani)

---

### Step 1: Open the Application
Navigate to `http://localhost:3000`. The **Command Center Overview** appears, showing the live status:
- Active Rescues: 1
- Meals in Pipeline: 80
- Available Receivers: 3
- Live Map showing Donor (Red), Volunteer Rahul (Cyan), and Receivers (Green).

### Step 2: Unstructured Surplus Intake
Click **[REPORT SURPLUS]** in navigation or header.
Under **AI Input**, click the sample Hindi preset:
> *"लगभग 80 लोगों का शाकाहारी खाना (Veg Biryani & Dal) बचा है, pickup तुरंत हो सकता है।"*  
or English:
> *"Around 80 plates of veg biryani and dal are left."*  
Click **[ANALYZE SURPLUS]**.

### Step 3: Structured AI Extraction & Human Confirmation
The **AI Extraction Card** displays:
- Food items: `Veg Biryani` (50 meals), `Dal Makhani` (30 meals)
- Category: `Vegetarian`
- Estimated Meals: `80`
- Ready for Pickup: `Yes (Ready Now)`
- Urgency: `HIGH`
- Confidence Score: `94%`
- Language Detected: `Hindi` / `English`
Click **[CONFIRM & CREATE RESCUE]**.

### Step 4: RescueClock & Batch Activation
The batch `AA-2026-00081` is created. The **RescueClock** immediately starts ticking with countdown and priority badge (`HIGH PRIORITY`). The digital **Food Passport** is cryptographically minted.

### Step 5: Explainable 7-Factor Smart Matching
Navigate to **Smart Matching**. Click **[RUN 7-FACTOR MATCHING]**.
The system computes:
1. **Aahar Mitra Foundation (NGO A)** — Match Score: `94/100` (Needs 50, Distance 2.1 km, Capacity 80, Veg: Yes)
2. **Saket Community Shelter (Shelter B)** — Match Score: `87/100` (Needs 30, Distance 3.7 km, Capacity 50, Veg: Yes)
Click **"WHY THIS MATCH?"** to inspect the 7-factor weighted scoring breakdown.

### Step 6: Multi-Receiver Knapsack Allocation
The system proposes the allocation:
- **NGO A**: `50 meals`
- **Shelter B**: `30 meals`
- Total: `80 meals (100% matched, 0 unallocated)`
Click **[CONFIRM ALLOCATION]**.

### Step 7: Volunteer Dispatch & Waypoint Routing
Click **[CREATE DISPATCH]**. Volunteer **Rahul Sharma** is assigned.
The system calculates the optimal sequential route:
- Stop 1 (Pickup): Grand Crystal Banquet (0 km, ETA 18 min)
- Stop 2 (Delivery 1): NGO A (2.1 km, ETA 28 min)
- Stop 3 (Delivery 2): Shelter B (4.8 km, ETA 42 min)
The route polyline is displayed across South Delhi on the Live Map.

### Step 8: Volunteer Mobile Flow & QR Pickup Scan
Switch to the **Volunteer View** or click the volunteer dispatch panel:
1. Click **[ACCEPT TASK]** → Status: `ACCEPTED`
2. Click **[ARRIVED AT BANQUET]** → Status: `ARRIVED_PICKUP`
3. Click **[SCAN FOOD PASSPORT]** → Simulates QR scan of token `AA-2026-XXXXX`.
4. Pickup confirmed! Batch status advances to `PICKED UP`.

### Step 9: Delivery Verification & Single-Use Enforcement
Volunteer proceeds to delivery:
1. Click **[ARRIVED AT RECEIVER]**
2. Click **[CONFIRM DELIVERY WITH RECEIVER QR]**
3. Custody is completed! Batch status advances to `DELIVERED`.
4. Attempting to scan the same QR code again produces: `BLOCKED_REUSE: Token already finalized and consumed`.

### Step 10: Live Analytics & Impact Verification
Navigate to **Operations Analytics**:
- **Total Meals Rescued Today**: Incremented by 80 meals.
- **Food Waste Avoided**: Incremented by ~34 kg.
- **Audit Trail**: Logs all 10 state transitions with timestamps and actor IDs.

---

## 1-Click Automated Demo

Judges can also click the prominent **[RUN RESCUE DEMO]** button in the top navigation bar at any time to instantly execute and visualize all 10 steps end-to-end, or **[RESET DEMO]** to restore the pristine baseline.
