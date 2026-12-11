# Aapka Aahar — ESP32 Smart Food Telemetry Node

Complete standalone IoT food monitoring node with direct Wi-Fi telemetry to the Aapka Aahar backend.

---

## 1. Components Bill of Materials (BOM)

| # | Component | Specifications / Model | Quantity | Purpose in Aapka Aahar |
|---|---|---|---|---|
| 1 | **Microcontroller** | ESP32 DevKit V1 (30-pin or 38-pin) with Wi-Fi & Bluetooth | 1 | Edge processing & Wi-Fi telemetry to backend |
| 2 | **Temperature Sensor** | Dallas DS18B20 Waterproof Stainless Steel Digital Probe | 1 | Measures core food temperature inside insulated transport container (hot holding >= 60 C) |
| 3 | **Spoilage / Gas Sensor** | MQ-135 Air Quality / Spoilage Gas Sensor Module | 1 | Detects volatile organic compounds, ammonia, and biogas from decomposing cooked food |
| 4 | **Weight Sensor Module** | HX711 24-bit ADC Amplifier + 5kg/20kg/50kg Load Cell | 1 | Measures surplus container gross weight (~0.28 kg/meal) |
| 5 | **Local Display** | 0.96 inch I2C OLED Display (SSD1306, 128x64 pixels, 4-pin) | 1 | Real-time on-container status: Temp, Weight, Gas, Safe/Alert badge |
| 6 | **Yellow LED** | 5mm Yellow Diffused LED | 1 | **Power ON / Boot Indicator** (Blinks during boot and Wi-Fi pairing) |
| 7 | **Green LED** | 5mm Green Diffused LED | 1 | **Safe Zone Indicator** (Solid ON when temperature >= 60 C & food is safe) |
| 8 | **Red LED** | 5mm Red Diffused LED | 1 | **Alert Zone Indicator** (Solid ON when temperature drops below 60 C or spoilage gas detected) |
| 9 | **Buzzer** | Active 5V Piezo Buzzer Module | 1 | **Audible Alert Alarm** (Rings when food enters bacterial danger zone) |
| 10 | **Pull-up Resistor** | 4.7k Ohm (Quarter Watt) | 1 | Required for DS18B20 OneWire bus stability |
| 11 | **Current Limiting Resistors** | 220 Ohm (Quarter Watt) | 3 | For Yellow, Green, and Red LEDs |
| 12 | **Prototyping Board** | Half-size or Full-size Solderless Breadboard | 1 | Circuit assembly |
| 13 | **Jumper Wires** | Male-to-Male & Male-to-Female Jumper Wires | 1 Pack (20-30 wires) | Connections between sensors and ESP32 |
| 14 | **Power Supply** | Micro-USB Cable (5V / 1A - 2A) or Power Bank | 1 | Power source for ESP32 and attached 5V/3.3V sensors |

---

## 2. Complete ESP32 DevKit V1 Pinout Wiring Table

| Component | Component Pin / Wire | ESP32 DevKit Pin | Wiring Details |
|---|---|---|---|
| **Yellow LED** (Power) | Anode (+) | **GPIO 26** | Connect via 220 Ohm resistor to GPIO 26 |
| | Cathode (-) | **GND** | Connect directly to Breadboard GND rail |
| **Green LED** (Safe) | Anode (+) | **GPIO 27** | Connect via 220 Ohm resistor to GPIO 27 |
| | Cathode (-) | **GND** | Connect directly to Breadboard GND rail |
| **Red LED** (Alert) | Anode (+) | **GPIO 14** | Connect via 220 Ohm resistor to GPIO 14 |
| | Cathode (-) | **GND** | Connect directly to Breadboard GND rail |
| **Active Buzzer** | Positive (+) / Signal | **GPIO 12** | Connect directly to GPIO 12 |
| | Negative (-) / GND | **GND** | Connect to Breadboard GND rail |
| **DS18B20 Temp Probe** | Red Wire (VCC) | **3.3V** (or 5V) | Connect to 3.3V Power Rail |
| | Black / Blue Wire (GND) | **GND** | Connect to GND Rail |
| | Yellow / White Wire (Data) | **GPIO 4** | Connect to GPIO 4 AND connect 4.7k Ohm resistor between Data and 3.3V |
| **MQ-135 Gas Sensor** | VCC | **VIN / 5V** | Gas heating coil needs 5V |
| | GND | **GND** | Connect to GND Rail |
| | AOUT (Analog Out) | **GPIO 34** | ESP32 ADC1 (Wi-Fi safe analog pin) |
| **HX711 Load Cell** | VCC | **3.3V** or **5V** | Connect to Power Rail |
| | GND | **GND** | Connect to GND Rail |
| | DT / DOUT (Data) | **GPIO 18** | Weight serial data |
| | SCK (Clock) | **GPIO 19** | Weight serial clock |
| **SSD1306 OLED (I2C)** | VCC | **3.3V** | Connect to 3.3V Rail |
| | GND | **GND** | Connect to GND Rail |
| | SDA | **GPIO 21** | ESP32 Hardware I2C Data |
| | SCL | **GPIO 22** | ESP32 Hardware I2C Clock |

---

## 3. Online Wokwi Simulator Demo

You can test and demonstrate the entire setup online at [wokwi.com](https://wokwi.com) without physical hardware:

1. The project zip file [`2.zip`](../../2.zip) contains:
   - `diagram.json`: Complete circuit layout with an authentic 830-point solderless breadboard (`wokwi-breadboard`), ESP32, 3 LEDs, 3 resistors, pull-up resistor, buzzer, OLED, DS18B20 probe, MQ-135 sensor, and HX711 module.
   - `sketch.ino`: Production firmware configured for Wokwi simulation with Aapka Aahar live batch data (`AA-2026-00081`, Grand Crystal Banquet, 80 meals, 22.4 kg).
   - `libraries.txt`: Pre-configured Arduino dependencies.
2. In Wokwi:
   - **Green LED Lit**: Under normal safe conditions (Temp $\ge 60^\circ\text{C}$, Gas normal, Weight $< 35\text{ kg}$), the **Green LED turns solid ON**, Red LED is OFF, and Buzzer is silent.
   - **Yellow LED**: Blinks 4 times during boot/Wi-Fi connection, then stays solidly ON as the power indicator.
   - **Simulate Alert**: Drag the DS18B20 temperature slider below $60^\circ\text{C}$ (e.g. $45^\circ\text{C}$) or increase the gas sensor above 1800 raw ADC. Immediately:
     - The **Red LED turns solid ON**.
     - The **Green LED turns OFF**.
     - The **Buzzer sounds repeated alarm beeps**.
     - The OLED display switches to `[ALERT!] RISK ZONE`!
