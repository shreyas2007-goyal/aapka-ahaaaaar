# Aapka Aahar - IoT Hardware & Sensor Telemetry System

This directory contains firmware, pinouts, and architecture for the Aapka Aahar cold chain monitoring system.

## Standalone ESP32 Node
Located in `iot/esp32/`:
- Firmware: `iot/esp32/aapka_aahar_iot_node.ino`
- Wiring Guide: `iot/esp32/README.md`
- Direct Wi-Fi Telemetry to backend API: `POST /api/iot/temperature`
- Sensors: Dallas DS18B20 digital temperature probe, MQ-135 food spoilage gas sensor, HX711 container weight load cell, 0.96 inch I2C OLED display
- Actuators: Yellow LED (Power blink), Green LED (Safe zone >= 60 C), Red LED + Buzzer (Alert zone < 60 C or spoilage)
