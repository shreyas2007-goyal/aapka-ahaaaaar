# Aapka Aahar — Relational Database Schema Specification

The prototype uses SQLAlchemy ORM configured with SQLite for zero-configuration local execution and 100% compatibility with PostgreSQL / PostGIS in production.

---

## Relational Entity Model (18 Tables)

```
Organization (Donors, NGOs, Shelters)
  ├── User (Roles: DONOR, RECEIVER, VOLUNTEER, ADMIN)
  ├── Venue (Banquet Halls, Kitchens)
  │     └── Event (Weddings, Banquets)
  │           └── FoodBatch
  │                 ├── FoodItem
  │                 ├── Match (7-factor breakdown)
  │                 │     └── Allocation (Multi-receiver split)
  │                 ├── Dispatch (Volunteer coordination)
  │                 │     └── Route (Waypoints, distance, duration)
  │                 ├── FoodPassport (Cryptographic token)
  │                 │     └── QRScan (Audit, pickup, delivery logs)
  │                 └── TemperatureRecord (IoT time series)
  └── ReceiverDemand (Demands, capacity, veg-only flag)

AuditLog (Immutable state transitions)
Notification (System dispatch alerts)
```

---

## Finite State Machine Transitions

```
REPORTED
   ↓
UNDER_REVIEW
   ↓
ELIGIBLE
   ↓
MATCHING
   ↓
MATCHED
   ↓
DISPATCHED
   ↓
PICKED_UP
   ↓
IN_TRANSIT
   ↓
DELIVERED
```

Failure States:
- `REJECTED` (Inspected and determined outside operational safety guidelines)
- `EXPIRED` (Rescue window lapsed before volunteer assignment)
- `UNSAFE` (Temperature monitoring alert triggered past holding limit)
- `ALTERNATIVE_PATHWAY` (Biogas or Composting facility redirect)
