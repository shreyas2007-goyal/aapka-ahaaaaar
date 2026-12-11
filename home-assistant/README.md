# Aapka Aahar — Local ESP32 + MQTT + Home Assistant Integration

**100% Local • Free & Open-Source • Zero Cloud Dependency • Non-Destructive**

---

## 1. System Architecture

```text
    ┌─────────────────────────────────────────────────────────┐
    │                       ESP32 DevKit                      │
    │  - DS18B20 Temp (°C)       - HX711 Load Cell (50kg)     │
    │  - MQ-135 Spoilage Gas     - SSD1306 OLED (I2C)         │
    │  - LEDs (Yellow/Green/Red) - Passive Alert Buzzer       │
    │                                                         │
    │      >>> EMBEDDED EDGE AI (TinyML C++ on chip) <<<      │
    │        predictFoodSafety() -> Category, Quality %,      │
    │        Safe Hours, Equivalent Meals, Recommendation     │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 │ Local Wi-Fi (802.11 b/g/n)
                                 │ MQTT Protocol (Port 1883)
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │               Eclipse Mosquitto MQTT Broker             │
    │                 Host LAN IP: 10.87.59.183                │
    │                        Port: 1883                       │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 │ Internal Docker Bridge / LAN
                                 │ MQTT Auto-Discovery
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │                  Home Assistant Core                    │
    │                URL: http://localhost:8123               │
    │             (or http://10.87.59.183:8123 on LAN)        │
    └────────────────────────────┬────────────────────────────┘
                                 │
                                 v
    ┌─────────────────────────────────────────────────────────┐
    │          Aapka Aahar Operations Dashboard (HA)          │
    │  - Live Food Freshness & Quality Gauges                 │
    │  - Real-time Cold-Chain Thermal Telemetry               │
    │  - Edge AI Inference Category & Strategic Action        │
    │  - Last-Will Device Availability Monitoring             │
    └─────────────────────────────────────────────────────────┘
```

---

## 2. Critical Configuration & Network Parameters

| Parameter | Configuration Value | Notes |
| :--- | :--- | :--- |
| **Home Assistant URL** | `http://localhost:8123` | LAN: `http://10.87.59.183:8123` |
| **MQTT Broker Host / IP** | `10.87.59.183` | Host Windows PC LAN IP |
| **MQTT Host Port** | `1883` | Internal container port: `1883` |
| **Authentication** | Anonymous (No password) | Local LAN only, zero cloud |
| **Device Identifier** | `IOT-DL-001` | Unique hardware node ID |
| **Batch Identifier** | `AA-2026-00081` | Current food rescue batch |
| **Device Name** | `Aapka Aahar ESP32` | Home Assistant device registry |
| **Manufacturer** | `Aapka Aahar` | Hardware vendor tag |
| **Model** | `ESP32 Edge AI Food Safety Node` | Hardware model tag |

---

## 3. Dedicated Firmware Files (`home-assistant/firmware/`)

* **[`aapka_aahar_esp32_mqtt.ino`](file:///d:/sih%20aapka%20aahar/home-assistant/firmware/aapka_aahar_esp32_mqtt.ino)**:
  Dedicated firmware implementing Wi-Fi connection, sensor readings, local TinyML Edge AI execution, OLED rendering, physical LED/buzzer alarms, and MQTT telemetry publishing with Home Assistant Auto-Discovery.
* **[`edge_ai_model.h`](file:///d:/sih%20aapka%20aahar/home-assistant/firmware/edge_ai_model.h)**:
  Trained on the 10,000-record Indian catering and cold-chain dataset (`historical_event_catering_10k.csv`). Runs 100% locally on the ESP32.

### ESP32 Network Settings in Firmware:
Open `aapka_aahar_esp32_mqtt.ino` and configure lines 114–146:
```cpp
const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

const char* MQTT_HOST = "10.87.59.183";  // Windows PC LAN IP (DO NOT use "localhost")
const uint16_t MQTT_PORT = 1883;
```

---

## 4. Hardware Pinout Preservation (Strict Compliance)

All physical GPIO assignments remain completely identical to the project specification:

| Component | ESP32 GPIO | Description |
| :--- | :--- | :--- |
| **Yellow LED** | `GPIO 26` | Power / Heartbeat indicator |
| **Green LED** | `GPIO 27` | Food SAFE indicator |
| **Red LED** | `GPIO 14` | Food ALERT / Spoilage warning indicator |
| **Buzzer** | `GPIO 12` | Active acoustic alarm for danger zone |
| **DS18B20 DQ** | `GPIO 4` | 1-Wire Digital Food Temperature Bus |
| **MQ-135 AOUT** | `GPIO 34` | Analog Spoilage Gas Sensor (ADC1 Channel 6) |
| **HX711 DT** | `GPIO 18` | 50kg Load Cell Data Line |
| **HX711 SCK** | `GPIO 19` | 50kg Load Cell Clock Line |
| **SSD1306 SDA** | `GPIO 21` | I2C Data (OLED 128x64 display) |
| **SSD1306 SCL** | `GPIO 22` | I2C Clock (OLED 128x64 display) |

---

## 5. Embedded Edge AI — Running Locally on ESP32

The Edge AI inference is executed directly inside `runEdgeAI()` on the ESP32 before publishing to MQTT:
```cpp
edgeResult = predictFoodSafety(
    foodTemperature,
    (float)gasValue,
    foodWeight,
    elapsedMinutes
);
```

### Outputs Published:
* **`edgeResult.category`**: `SPOILAGE_SAFE` (0), `SPOILAGE_MODERATE` (1), `SPOILAGE_CRITICAL` (2)
* **`edgeResult.categoryLabel`**: `"SAFE"`, `"MODERATE_WARN"`, `"CRITICAL_ALERT"`
* **`edgeResult.qualityScorePct`**: Dynamic 0.0% to 100.0% food freshness score
* **`edgeResult.safeRemainingHours`**: Safe consumption shelf-life window (hours)
* **`edgeResult.estimatedMeals`**: Scaled rescue meals count based on load cell ($0.28\text{ kg/meal}$)
* **`edgeResult.recommendation`**: `"Standard Courier Route"`, `"Fast-Track Nearby NGO"`, or `"Divert to FPU / Biogas"`

---

## 6. MQTT Topics & Discovery

### Base Topic:
`aapka_aahar/IOT-DL-001/`

### Telemetry Topics:
* `aapka_aahar/IOT-DL-001/availability` $\rightarrow$ `"online"` / `"offline"` (Retained + LWT)
* `aapka_aahar/IOT-DL-001/telemetry` $\rightarrow$ Complete JSON payload
* `aapka_aahar/IOT-DL-001/temperature` $\rightarrow$ e.g. `62.4`
* `aapka_aahar/IOT-DL-001/gas` $\rightarrow$ e.g. `2420`
* `aapka_aahar/IOT-DL-001/weight` $\rightarrow$ e.g. `22.40`
* `aapka_aahar/IOT-DL-001/meals` $\rightarrow$ e.g. `80`
* `aapka_aahar/IOT-DL-001/quality` $\rightarrow$ e.g. `89.5`
* `aapka_aahar/IOT-DL-001/shelf_life` $\rightarrow$ e.g. `6.2`
* `aapka_aahar/IOT-DL-001/elapsed_minutes` $\rightarrow$ e.g. `30.0`
* `aapka_aahar/IOT-DL-001/ai_status` $\rightarrow$ `"SAFE"`
* `aapka_aahar/IOT-DL-001/ai_category` $\rightarrow$ `"SAFE"`
* `aapka_aahar/IOT-DL-001/recommendation` $\rightarrow$ `"Standard Courier Route"`

### Auto-Discovery Topic:
`homeassistant/sensor/IOT-DL-001/<entity_id>/config`

---

## 7. Important MQ-135 Physical Hardware Safety Notice

> [!WARNING]
> **MQ-135 Analog Output Voltage vs. ESP32 ADC Input Limit**:
> * The MQ-135 module requires **5V VCC** to power its internal heating coil ($\text{SnO}_2$ tin dioxide element).
> * In Wokwi simulation, analog inputs do not harm the simulated microcontroller.
> * **However, on physical hardware**: when high concentrations of volatile food spoilage gases (ammonia, sulfides, ethanol) are present, the physical analog output pin (`AOUT`) can climb above $4.0\text{V} - 4.8\text{V}$.
> * ESP32 GPIO pins have an absolute maximum rating of **$3.6\text{V}$**. Feeding $5\text{V}$ directly into GPIO 34 can degrade or damage the ESP32 ADC gate.
>
> **Recommended Physical Protection (Voltage Divider)**:
> Insert a simple 2-resistor voltage divider between the MQ-135 `AOUT` pin and ESP32 `GPIO 34`:
> * $R_1 = 1\text{ k}\Omega$ (between `AOUT` and `GPIO 34`)
> * $R_2 = 2\text{ k}\Omega$ (between `GPIO 34` and `GND`)
> * Ratio: $V_{\text{ESP32}} = V_{\text{AOUT}} \times \frac{2}{1 + 2} = 5.0\text{V} \times 0.667 = 3.33\text{V}$ (100% safe for ESP32).
>
> *Note: In accordance with the non-destructive rule, `iot/wokwi/diagram.json` has NOT been modified.*

---

## 8. Windows Firewall / Local Network

To ensure the ESP32 can send MQTT packets to your computer over your local Wi-Fi, ensure Windows Defender Firewall allows incoming connections on port `1883`.

If needed, run this command in PowerShell as Administrator:
```powershell
New-NetFirewallRule -DisplayName "Mosquitto MQTT Local" -Direction Inbound -LocalPort 1883 -Protocol TCP -Action Allow
```

---

## 9. Starting and Stopping the Docker Services

The stack is managed via Docker Compose located in this directory:

### Start Services:
```powershell
cd "d:\sih aapka aahar\home-assistant"
docker compose up -d
```

### Stop Services:
```powershell
cd "d:\sih aapka aahar\home-assistant"
docker compose down
```

---

## 10. Non-Destructive Integrity Confirmation

* **No existing project files were modified.**
* All new services, Docker files, configurations, and firmware are strictly isolated inside `home-assistant/`.
