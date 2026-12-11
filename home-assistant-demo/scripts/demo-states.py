#!/usr/bin/env python3
"""
=============================================================================
AAPKA AAHAR — LOCAL DEMO CONTROLLER & STATE SIMULATOR
Implements STEP 12 (Testing) and STEP 13 (Demo Mode: SAFE -> WARN -> CRITICAL)
Connects directly to local Mosquitto broker (port 1883) and publishes telemetry.
Uses the EXACT same Edge AI inference equations as edge_ai_model.h!
=============================================================================
"""

import sys
import time
import json
try:
    import paho.mqtt.client as mqtt
except ImportError:
    print("[ERROR] 'paho-mqtt' library is required to run this script.")
    print("Install it with: pip install paho-mqtt")
    sys.exit(1)

MQTT_HOST = "localhost"
MQTT_PORT = 1883
DEVICE_ID = "IOT-DL-001"
BATCH_ID = "AA-2026-00081"
TOPIC_BASE = f"aapka_aahar/{DEVICE_ID}"

# EXACT Python port of edge_ai_model.h inference logic
def classify_food_safety(temp_c: float, gas_adc: float, weight_kg: float, elapsed_min: float) -> int:
    if temp_c <= 4.95:
        return 0 if gas_adc <= 3099.50 else 2
    else:
        if gas_adc <= 2772.50:
            if temp_c <= 59.95:
                if elapsed_min <= 135.00:
                    return 0 if temp_c <= 5.05 else 1
                else:
                    return 1 if gas_adc <= 2540.50 else 2
            else:
                return 0
        else:
            if elapsed_min <= 105.00:
                if gas_adc <= 3220.00:
                    return 1 if temp_c <= 59.75 else 0
                else:
                    return 2
            else:
                if gas_adc <= 3061.50:
                    return 2 if temp_c <= 44.80 else 1
                else:
                    return 2

def predict_food_safety(temp_c: float, gas_adc: float, weight_kg: float, elapsed_min: float):
    cat = classify_food_safety(temp_c, gas_adc, weight_kg, elapsed_min)
    
    # Regression equations from train_iot_edge_model.py
    hours = 11.0662 - (0.0209 * temp_c) - (0.0020 * gas_adc) + (0.0029 * weight_kg) - (0.0118 * elapsed_min)
    hours = max(0.1, min(12.0, hours))
    
    qual = 177.5201 - (0.2369 * temp_c) - (0.0364 * gas_adc) + (0.0340 * weight_kg) - (0.1192 * elapsed_min)
    qual = max(5.0, min(99.0, qual))
    
    meals = max(1, round(weight_kg / 0.28))
    
    if cat == 0:
        label = "SAFE"
        rec = "Standard Courier Route"
    elif cat == 1:
        label = "MODERATE_WARN"
        rec = "Fast-Track Nearby NGO"
    else:
        label = "CRITICAL_ALERT"
        rec = "Divert to FPU / Biogas"
        
    return {
        "category": cat,
        "categoryLabel": label,
        "qualityScorePct": round(qual, 1),
        "safeRemainingHours": round(hours, 1),
        "estimatedMeals": meals,
        "recommendation": rec
    }

def publish_state(client, state_name, temp, gas, weight, elapsed):
    pred = predict_food_safety(temp, gas, weight, elapsed)
    print(f"\n[{state_name.upper()} STATE]")
    print(f"  Inputs: Temp={temp}°C | Gas={gas} ADC | Weight={weight}kg | Elapsed={elapsed}min")
    print(f"  Edge AI Output: Status={pred['categoryLabel']} | Quality={pred['qualityScorePct']}% | SafeHours={pred['safeRemainingHours']}h | Rec={pred['recommendation']}")

    # Availability
    client.publish(f"{TOPIC_BASE}/availability", "online", retain=True)

    # Telemetry Topics
    client.publish(f"{TOPIC_BASE}/temperature", f"{temp:.1f}", retain=True)
    client.publish(f"{TOPIC_BASE}/gas", f"{int(gas)}", retain=True)
    client.publish(f"{TOPIC_BASE}/weight", f"{weight:.2f}", retain=True)
    client.publish(f"{TOPIC_BASE}/meals", f"{pred['estimatedMeals']}", retain=True)
    client.publish(f"{TOPIC_BASE}/quality", f"{pred['qualityScorePct']:.1f}", retain=True)
    client.publish(f"{TOPIC_BASE}/shelf_life", f"{pred['safeRemainingHours']:.1f}", retain=True)
    client.publish(f"{TOPIC_BASE}/elapsed_minutes", f"{elapsed:.1f}", retain=True)
    client.publish(f"{TOPIC_BASE}/ai_status", pred['categoryLabel'], retain=True)
    client.publish(f"{TOPIC_BASE}/ai_category", pred['categoryLabel'], retain=True)
    client.publish(f"{TOPIC_BASE}/recommendation", pred['recommendation'], retain=True)

    payload = {
        "device_id": DEVICE_ID,
        "batch_id": BATCH_ID,
        "temperature_c": temp,
        "gas_adc": gas,
        "weight_kg": weight,
        "meals": pred['estimatedMeals'],
        "elapsed_min": elapsed,
        "ai_status": pred['categoryLabel'],
        "quality_pct": pred['qualityScorePct'],
        "safe_hours": pred['safeRemainingHours'],
        "recommendation": pred['recommendation']
    }
    client.publish(f"{TOPIC_BASE}/telemetry", json.dumps(payload), retain=False)
    print("  -> Telemetry published to MQTT broker successfully.")

def main():
    print("=================================================================")
    print("  AAPKA AAHAR — LOCAL DEMO CONTROLLER")
    print("  Connecting to Mosquitto at localhost:1883...")
    print("=================================================================")

    client = mqtt.Client(client_id="AapkaAahar-Demo-Controller")
    try:
        client.connect(MQTT_HOST, MQTT_PORT, 60)
    except Exception as e:
        print(f"[ERROR] Could not connect to Mosquitto broker at {MQTT_HOST}:{MQTT_PORT}")
        print(f"Details: {e}")
        print("Ensure Mosquitto container is running: cd home-assistant-demo && docker compose up -d")
        sys.exit(1)

    client.loop_start()

    # Step 1: Demonstrate SAFE State
    publish_state(client, "1. Safe Cold-Chain", temp=4.0, gas=500, weight=22.4, elapsed=30.0)
    print("Holding for 10 seconds (observe Home Assistant Dashboard)...")
    time.sleep(10)

    # Step 2: Demonstrate WARNING State (Danger Zone, temperature elevation)
    publish_state(client, "2. Moderate Warning (Thermal Elevation)", temp=15.0, gas=1800, weight=18.0, elapsed=120.0)
    print("Holding for 10 seconds (observe Home Assistant Dashboard)...")
    time.sleep(10)

    # Step 3: Demonstrate CRITICAL State (Danger Zone + high volatile gases)
    publish_state(client, "3. Critical Spoilage Alert", temp=35.0, gas=3500, weight=10.0, elapsed=240.0)
    print("\nDemonstration loop completed.")
    client.loop_stop()
    client.disconnect()

if __name__ == "__main__":
    main()
