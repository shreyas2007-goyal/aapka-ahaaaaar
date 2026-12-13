/*
 * Aapka Aahar — Smart Food Rescue Temperature Monitor
 * Target Hardware: Arduino Uno R3 / R4
 * Sensors: Dallas DS18B20 Waterproof Digital Temperature Probe (OneWire)
 * 
 * Pinout Connections:
 * - DS18B20 VCC (Red)   -> Arduino 5V
 * - DS18B20 GND (Black) -> Arduino GND
 * - DS18B20 Data (Yellow/White) -> Arduino Digital Pin 2
 * - Pullup Resistor: 4.7k Ohm between Data (Pin 2) and 5V
 * 
 * Communication:
 * - Emits clean JSON telemetry strings over USB Serial (9600 baud)
 * - Read by Raspberry Pi edge gateway daemon (or USB-connected host)
 */

#include <OneWire.h>
#include <DallasTemperature.h>

// Digital Pin 2 for OneWire Bus
#define ONE_WIRE_BUS 2

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

// Device & Telemetry Identifiers
const char* DEVICE_ID = "IOT-AA-001";
const char* BATCH_ID  = "AA-2026-00081";

// Status LED (Built-in Pin 13)
const int LED_PIN = 13;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  
  sensors.begin();
  sensors.setResolution(11); // 0.125°C resolution (fast ~375ms conversion)
  
  // Flash LED twice to confirm boot
  for (int i = 0; i < 2; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(150);
    digitalWrite(LED_PIN, LOW);
    delay(150);
  }
}

void loop() {
  // Request temperature from probe
  sensors.requestTemperatures();
  float tempC = sensors.getTempCByIndex(0);

  // Blink LED during reading
  digitalWrite(LED_PIN, HIGH);
  delay(50);
  digitalWrite(LED_PIN, LOW);

  if (tempC != DEVICE_DISCONNECTED_C && tempC > -55.0 && tempC < 125.0) {
    // Format JSON payload for Raspberry Pi gateway ingestion
    Serial.print("{\"device_id\":\"");
    Serial.print(DEVICE_ID);
    Serial.print("\",\"batch_id\":\"");
    Serial.print(BATCH_ID);
    Serial.print("\",\"temperature_celsius\":");
    Serial.print(tempC, 2);
    Serial.print(",\"safe_zone\":");
    Serial.print(tempC >= 60.0 ? "true" : "false");
    Serial.println("}");
  } else {
    // Sensor disconnected or read error
    Serial.print("{\"device_id\":\"");
    Serial.print(DEVICE_ID);
    Serial.println("\",\"error\":\"SENSOR_DISCONNECTED\"}");
  }

  // Sample interval: 5 seconds
  delay(5000);
}
