# Aapka Aahar — 100% Local Wokwi ESP32 Simulation + MQTT + Home Assistant Demo

**100% Local • Free & Open-Source • Zero Cloud • Non-Destructive Isolated Demo**

---

## 1. System Architecture

```text
    ┌─────────────────────────────────────────────────────────┐
    │                 WOKWI ESP32 SIMULATION                  │
    │  - DS18B20 Virtual Sensor (Temp slider 0–80 °C)         │
    │  - MQ-135 Virtual Gas Sensor (0–4095 ADC)               │
    │  - HX711 50kg Load Cell (0–50 kg slider)                │
    │  - SSD1306 128x64 OLED (Dual-Page Telemetry Display)    │
    │  - Yellow LED (Power), Green LED (Safe), Red LED (Alert)│
    │  - Active Buzzer (Chirp / Alarm)                        │
    │                                                         │
    │     >>> EMBEDDED EDGE AI (TinyML C++ Engine) <<<        │
    │       predictFoodSafety() -> Category, Quality %,       │
    │       Safe Hours, Estimated Meals, Recommendation       │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 │ Wi-Fi: "Wokwi-GUEST"
                                 │ MQTT / WebSockets (Port 1883 / 9001)
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │             Eclipse Mosquitto (Local Docker)            │
    │              Ports: 1883 (TCP) / 9001 (WS)              │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 │ MQTT Auto-Discovery
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │          Home Assistant Core (Local Docker)             │
    │              URL: http://localhost:8123                 │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │       Aapka Aahar Operations Dashboard (Lovelace)       │
    │  - Real-Time Sensor Cards (Temp, Gas, Weight, Meals)    │
    │  - Food Freshness & Thermal Gauges                      │
    │  - Edge AI Inference & Recommendation Card              │
    │  - Live Device Connectivity Monitor                     │
    └─────────────────────────────────────────────────────────┘
```

---

## 2. Quick-Start Instructions

### Step A: Start the Local Docker Containers
Open a terminal in `home-assistant-demo/`:
```powershell
cd "d:\sih aapka aahar\home-assistant-demo"
docker compose up -d
```
*(Or double-click `scripts\start-demo.bat`)*

### Step B: Open Home Assistant
* **URL**: [http://localhost:8123](http://localhost:8123)
* Open the **"Aapka Aahar — Smart Food Rescue & Cold-Chain"** dashboard.

### Step C: Launch the Wokwi Simulation
1. Open [Wokwi ESP32 Simulator](https://wokwi.com/projects/new/esp32).
2. Replace `sketch.ino` with [`wokwi/sketch.ino`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/wokwi/sketch.ino).
3. Click the **"+"** button, create `edge_ai_model.h`, and paste [`wokwi/edge_ai_model.h`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/wokwi/edge_ai_model.h).
4. Replace `diagram.json` with [`wokwi/diagram.json`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/wokwi/diagram.json).
5. In the Library Manager tab, paste [`wokwi/libraries.txt`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/wokwi/libraries.txt).
6. Press **Play**.

---

## 3. How Wokwi Connects to MQTT

### The Browser Simulation Sandbox:
In a standard web browser, Wokwi runs the ESP32 firmware inside WebAssembly. Browsers cannot open raw TCP sockets directly to private local IPs (`localhost:1883`) without a tunnel or bridge.

### Supported Connection Methods:
1. **Wokwi IoT Gateway / Wokwi Bridge**:
   Wokwi provides the `wokwi-bridge` tool which connects your local network adapter directly to Wokwi simulation over an encrypted tunnel.
   * Download: `https://github.com/wokwi/wokwi-bridge/releases`
   * Run: `wokwi-bridge.exe`
   * Set `MQTT_HOST = "10.0.2.2"` in `sketch.ino`.
2. **Local Python Demo Controller ([`scripts/demo-states.py`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/scripts/demo-states.py))**:
   To test the entire MQTT $\rightarrow$ Home Assistant $\rightarrow$ Dashboard pipeline immediately without needing Wokwi Bridge:
   ```powershell
   py -3.12 scripts\demo-states.py
   ```
   This script runs the **exact same Edge AI inference equations** from `edge_ai_model.h` and automatically cycles through **SAFE $\rightarrow$ WARNING $\rightarrow$ CRITICAL** states.

---

## 4. Demonstrating the 3 Food Safety States

| State | Sensor Inputs | Physical ESP32 Actuators | Edge AI Output | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **SAFE** | Temp: **4.0 °C**<br>Gas: **500 ADC**<br>Weight: **22.4 kg** | • Yellow LED: ON<br>• Green LED: ON<br>• Red LED: OFF<br>• Buzzer: OFF | • Status: **SAFE**<br>• Quality: **~92%**<br>• Safe Hours: **~8.5h**<br>• Meals: **80** | `"Standard Courier Route"` |
| **WARNING** | Temp: **15.0 °C**<br>Gas: **1800 ADC**<br>Weight: **18.0 kg** | • Yellow LED: ON<br>• Green LED: **Blinking**<br>• Red LED: OFF<br>• Buzzer: **Chirp** | • Status: **MODERATE_WARN**<br>• Quality: **~68%**<br>• Safe Hours: **~4.2h**<br>• Meals: **64** | `"Fast-Track Nearby NGO"` |
| **CRITICAL** | Temp: **35.0 °C**<br>Gas: **3500 ADC**<br>Weight: **10.0 kg** | • Yellow LED: ON<br>• Green LED: OFF<br>• Red LED: **ON**<br>• Buzzer: **Alarm** | • Status: **CRITICAL_ALERT**<br>• Quality: **~18%**<br>• Safe Hours: **~0.5h**<br>• Meals: **36** | `"Divert to FPU / Biogas"` |

---

## 5. MQTT Topics & Discovery

* **Availability**: `aapka_aahar/IOT-DL-001/availability` (`online` / `offline` with Last Will)
* **Temperature**: `aapka_aahar/IOT-DL-001/temperature`
* **Gas**: `aapka_aahar/IOT-DL-001/gas`
* **Weight**: `aapka_aahar/IOT-DL-001/weight`
* **Estimated Meals**: `aapka_aahar/IOT-DL-001/meals`
* **Quality Score**: `aapka_aahar/IOT-DL-001/quality`
* **Safe Remaining**: `aapka_aahar/IOT-DL-001/shelf_life`
* **Elapsed Time**: `aapka_aahar/IOT-DL-001/elapsed_minutes`
* **AI Status**: `aapka_aahar/IOT-DL-001/ai_status`
* **AI Category**: `aapka_aahar/IOT-DL-001/ai_category`
* **Recommendation**: `aapka_aahar/IOT-DL-001/recommendation`
* **Full Telemetry**: `aapka_aahar/IOT-DL-001/telemetry`

---

## 6. Home Assistant Entities

* `sensor.aapka_aahar_temperature`
* `sensor.aapka_aahar_gas`
* `sensor.aapka_aahar_food_weight`
* `sensor.aapka_aahar_estimated_meals`
* `sensor.aapka_aahar_quality_score`
* `sensor.aapka_aahar_safe_remaining`
* `sensor.aapka_aahar_elapsed_time`
* `sensor.aapka_aahar_ai_status`
* `sensor.aapka_aahar_ai_category`
* `sensor.aapka_aahar_recommendation`
* `binary_sensor.aapka_aahar_device_connection`

---

## 7. Replacing Wokwi with a Physical ESP32 in the Future

The entire architecture is designed so that when you acquire physical hardware, **zero modifications** are needed in Mosquitto, Home Assistant, or the Dashboard.

Only change these two lines in [`wokwi/sketch.ino`](file:///d:/sih%20aapka%20aahar/home-assistant-demo/wokwi/sketch.ino):
```cpp
// Change from "Wokwi-GUEST" to your home/office Wi-Fi
const char* WIFI_SSID     = "YOUR_HOME_WIFI";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Change MQTT_HOST to your PC's LAN IP address
const char* MQTT_HOST     = "10.87.59.183";
```
Flash to the ESP32 board, and it will immediately publish to the exact same topics and appear in Home Assistant!
