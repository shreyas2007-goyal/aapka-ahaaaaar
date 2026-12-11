# Aapka Aahar — Quickstart Guide

> **Predict the surplus. Rescue it in time.**  
> Real-Time AI Food Rescue Orchestration Infrastructure.

---

## ⚡ 1-Click Launch Options

### Option A: With Docker (Recommended — Guaranteed to work on Any OS)
No Node.js or Python configuration needed.

* **Windows**: Double-click `docker-start.bat`
* **Mac / Linux**: Open Terminal and run:
  ```bash
  chmod +x docker-start.sh
  ./docker-start.sh
  ```
To stop: Double-click `docker-stop.bat` or `./docker-stop.sh`.

---

### Option B: Local Execution (Without Docker)
Requires **Python 3.10+** and **Node.js 18+**.

* **Windows**: Double-click `start_all.bat`
  *(This will automatically check dependencies, start FastAPI on port 8001 and Next.js on port 3000, then open your browser).*
* **Mac / Linux**:
  ```bash
  chmod +x start_all.sh
  ./start_all.sh
  ```
To stop: Double-click `stop_all.bat` or `./stop_all.sh`.

---

## 🌐 URLs & Access
* **Frontend Portal**: [http://localhost:3000](http://localhost:3000)
* **Backend API Docs (Swagger)**: [http://localhost:8001/docs](http://localhost:8001/docs)
* **API Healthcheck**: [http://localhost:8001/](http://localhost:8001/)

---

## 👥 Demo Logins / Roles
Clicking any role card on the sign-in screen immediately authenticates you:
1. **Central Operations Admin**: Aditi Sharma (`aditi.sharma@aapkahaar.gov.in`)
2. **Food Donor / Organizer**: Vikramaditya Singhania (`vikram.singhania@grandmilan.in`)
3. **Verified NGO Receiver**: Sunita Deshmukh (`sunita.deshmukh@rotibank.org`)
4. **Rapid Courier Driver**: Rahul Sharma (`rahul.sharma@delhicourier.in`)

---

## 📁 Project Structure
```
├── docker-compose.yml       # Production multi-container orchestration
├── docker-start.bat / .sh   # 1-click Docker launchers
├── start_all.bat / .sh      # 1-click Local launchers
├── backend/                 # FastAPI orchestration core
│   ├── app/                 # Routers, ML prediction engine, CVRP routing, IoT
│   ├── Dockerfile           # Backend container specification
│   └── requirements.txt     # Python dependencies
├── frontend/                # Next.js 14 Web Command Center
│   ├── app/                 # Next.js App Router (pages & layouts)
│   ├── components/          # Interactive dashboard components
│   ├── public/              # Brand assets & Aapka Aahar logo
│   └── Dockerfile           # Frontend multi-stage container
└── aapka_aahar.db           # Pre-seeded SQLite operations database
```
