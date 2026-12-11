# Aapka Aahar — Wokwi ESP32 Edge AI Simulation Guide

> **Microcontroller**: ESP32 DevKit V1  
> **Sensors**: Dallas DS18B20 Temp Probe, MQ-135 Gas Spoilage Sensor, HX711 50kg Load Cell, 0.96" SSD1306 OLED  
> **Actuators**: Yellow LED (Power), Green LED (Safe Status), Red LED (Alert Spoilage), Active Buzzer  
> **Edge AI**: Trained Decision Tree + Regression Model on 10,000 Event Catering & Cold-Chain Records  

---

## 🚀 How to Run on Wokwi in 30 Seconds

1. Open [Wokwi ESP32 Simulator](https://wokwi.com/projects/new/esp32).
2. Copy the contents of [`sketch.ino`](file:///d:/sih%20aapka%20aahar/iot/wokwi/sketch.ino) into the **sketch.ino** tab.
3. Click the **"+" tab** in Wokwi, create a file named `edge_ai_model.h`, and paste the contents of [`edge_ai_model.h`](file:///d:/sih%20aapka%20aahar/iot/wokwi/edge_ai_model.h).
4. Switch to the **diagram.json** tab in Wokwi and replace its content with [`diagram.json`](file:///d:/sih%20aapka%20aahar/iot/wokwi/diagram.json).
5. Switch to the **Library Manager** tab in Wokwi and paste the lines from [`libraries.txt`](file:///d:/sih%20aapka%20aahar/iot/wokwi/libraries.txt).
6. Click the green **Play (Start Simulation)** button!

---

## 🧪 Testing the Trained Edge AI Model in Simulation

Once the simulation starts, test the trained Edge AI by changing sensor inputs in real time:

| Action in Wokwi | Sensor Value | Edge AI Prediction | Hardware Reaction |
| :--- | :--- | :--- | :--- |
| **Hot Holding** (Normal) | DS18B20 Temp = **65°C**, Gas = **2400** | `SAFE` (Quality: ~95%, Shelf-Life: ~7 hrs) | **Green LED ON**, Red OFF, Buzzer silent |
| **Cold Chain Safe** | DS18B20 Temp = **4.5°C**, Gas = **2100** | `SAFE` (Quality: ~98%, Shelf-Life: ~8.5 hrs) | **Green LED ON**, Red OFF, Buzzer silent |
| **Temperature Danger Zone** | Click DS18B20 and slide temp to **35°C** | `MODERATE_WARN` (Quality: ~65%, Shelf-Life: ~2.5 hrs) | **Green LED Blinks**, Warning chirp, Rec: "Fast-Track Nearby NGO" |
| **Food Decomposition / Spoilage** | Slide MQ-135 Gas above **3200 ADC** or Temp to **38°C** for >2 hrs | `CRITICAL_ALERT` (Quality: <30%, Shelf-Life: <0.5 hrs) | **Red LED ON**, **Buzzer ALARM**, Rec: "Divert to FPU / Biogas" |
| **Load Cell Container Weight** | Adjust HX711 Load Cell weight | Real-time meals count calculated: `weight_kg / 0.28` | OLED shows updated meals count |

---

## 📊 Retraining the Model

To retrain the Edge AI model on new datasets or updated temperature logs from `aapka_aahar.db`:
```bash
py iot/train_iot_edge_model.py
```
This will automatically evaluate accuracy and generate updated C++ code in `iot/wokwi/edge_ai_model.h`.
