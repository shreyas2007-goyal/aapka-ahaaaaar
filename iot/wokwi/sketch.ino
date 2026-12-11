/* ==============================================================================
 * AAPKA AAHAR — ESP32 SMART FOOD RESCUE & COLD-CHAIN TELEMETRY NODE
 * Microcontroller : ESP32 DevKit V1
 * Sensors         : 50kg Load Cell (HX711), DS18B20 Temp, MQ-135 Gas, SSD1306 OLED
 * Actuators       : Yellow LED (Power/Sys), Green LED (Safe), Red LED (Alert), Buzzer
 * Intelligence    : Embedded Edge AI TinyML Model (Trained on 10,000 Catering Records)
 * ============================================================================== */

#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <HX711.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>
#include "edge_ai_model.h"

// ------------------------------------------------------------------------------
// 1. PIN DEFINITIONS
// ------------------------------------------------------------------------------
#define PIN_LED_YELLOW  26    // Yellow LED: Power / System ON
#define PIN_LED_GREEN   27    // Green LED: SAFE Status
#define PIN_LED_RED     14    // Red LED: ALERT Status
#define PIN_BUZZER      12    // Active Buzzer

#define PIN_ONEWIRE_BUS  4    // DS18B20 Data Line
#define PIN_GAS_SENSOR  34    // MQ-135 Analog In (ADC1)

#define PIN_HX711_DOUT  18    // 50kg Load Cell DT
#define PIN_HX711_SCK   19    // 50kg Load Cell SCK

#define OLED_SDA        21    // I2C SDA
#define OLED_SCL        22    // I2C SCL

// ------------------------------------------------------------------------------
// 2. NETWORK & BACKEND
// ------------------------------------------------------------------------------
const char* WIFI_SSID     = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

const char* SERVER_ENDPOINT = "http://192.168.1.100:8001/api/iot/temperature";
const char* DEVICE_ID       = "IOT-DL-001";
const char* BATCH_ID        = "AA-2026-00081";

// ------------------------------------------------------------------------------
// 3. HARDWARE OBJECTS & RUNTIME VARIABLES
// ------------------------------------------------------------------------------
OneWire oneWire(PIN_ONEWIRE_BUS);
DallasTemperature tempSensors(&oneWire);

HX711 scale;

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
bool oledAvailable = false;

// Sensor Readings
float foodTemperature = 62.4; // Default starting hot-holding temp
float foodWeight      = 22.40; // 50kg scale standard container weight (80 meals)
int   gasValue        = 2420;  // Normal fresh baseline
float elapsedMinutes  = 30.0;  // Minutes elapsed since preparation
unsigned long bootMillis = 0;

// Edge AI Prediction Result
EdgePrediction edgeResult;

unsigned long lastTelemetryTime = 0;
const unsigned long TELEMETRY_INTERVAL_MS = 10000;

unsigned long lastAlertTime = 0;
const unsigned long ALERT_REPEAT_MS = 4000;
int oledPage = 0;
unsigned long lastPageFlip = 0;

// ------------------------------------------------------------------------------
// 4. BUZZER SOUNDS
// ------------------------------------------------------------------------------
void soundAlertBuzzer() {
  digitalWrite(PIN_BUZZER, HIGH);
  delay(120);
  digitalWrite(PIN_BUZZER, LOW);
  delay(80);
  digitalWrite(PIN_BUZZER, HIGH);
  delay(120);
  digitalWrite(PIN_BUZZER, LOW);
}

void soundWarnChirp() {
  digitalWrite(PIN_BUZZER, HIGH);
  delay(50);
  digitalWrite(PIN_BUZZER, LOW);
}

// ------------------------------------------------------------------------------
// 5. ACTUATOR CONTROL (DRIVEN BY EDGE ML PREDICTIONS)
// ------------------------------------------------------------------------------
void updateIndicators() {
  // Power LED is ALWAYS solid ON
  digitalWrite(PIN_LED_YELLOW, HIGH);

  if (edgeResult.category == SPOILAGE_SAFE) {
    // --- SAFE: GREEN LED ON, RED OFF, BUZZER OFF ---
    digitalWrite(PIN_LED_GREEN, HIGH);
    digitalWrite(PIN_LED_RED,   LOW);
    digitalWrite(PIN_BUZZER,    LOW);
  } else if (edgeResult.category == SPOILAGE_MODERATE) {
    // --- MODERATE WARNING: GREEN BLINKING, RED OFF, WARN CHIRP ---
    digitalWrite(PIN_LED_GREEN, (millis() / 500) % 2 == 0 ? HIGH : LOW);
    digitalWrite(PIN_LED_RED,   LOW);
    if (millis() - lastAlertTime >= ALERT_REPEAT_MS * 2) {
      soundWarnChirp();
      lastAlertTime = millis();
    }
  } else {
    // --- CRITICAL ALERT: RED LED SOLID, GREEN OFF, REPEATING ALARM ---
    digitalWrite(PIN_LED_GREEN, LOW);
    digitalWrite(PIN_LED_RED,   HIGH);

    if (millis() - lastAlertTime >= ALERT_REPEAT_MS) {
      soundAlertBuzzer();
      lastAlertTime = millis();
    }
  }
}

// ------------------------------------------------------------------------------
// 6. OLED DISPLAY (MULTI-PAGE REAL-TIME DASHBOARD)
// ------------------------------------------------------------------------------
void updateOledDisplay() {
  if (!oledAvailable) return;

  // Toggle display page every 4 seconds
  if (millis() - lastPageFlip > 4000) {
    oledPage = (oledPage + 1) % 2;
    lastPageFlip = millis();
  }

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  // Header Banner
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("AAPKA AAHAR [EDGE AI]");
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  if (oledPage == 0) {
    // --- PAGE 1: PHYSICAL SENSORS & REAL-TIME ML INFERENCE ---
    display.setCursor(0, 14);
    display.print("Temp: ");
    display.print(foodTemperature, 1);
    display.print("C");
    if (foodTemperature >= 60.0) display.print(" [HOT]");
    else if (foodTemperature <= 5.0) display.print(" [COLD]");
    else display.print(" [DANGER]");

    display.setCursor(0, 26);
    display.print("Gas:  ");
    display.print(gasValue);
    display.print(" ADC");
    if (gasValue > 3200) display.print(" [GAS!]");

    display.setCursor(0, 38);
    display.print("Load: ");
    display.print(foodWeight, 1);
    display.print("kg (");
    display.print(edgeResult.estimatedMeals);
    display.print("m)");

    display.setCursor(0, 52);
    display.print("AI: ");
    if (edgeResult.category == SPOILAGE_SAFE) {
      display.print("SAFE (");
      display.print((int)edgeResult.qualityScorePct);
      display.print("%)");
    } else if (edgeResult.category == SPOILAGE_MODERATE) {
      display.print("WARN (");
      display.print((int)edgeResult.qualityScorePct);
      display.print("%)");
    } else {
      display.print("ALERT SPOILED!");
    }
  } else {
    // --- PAGE 2: LOGISTICS & ACTION RECOMMENDATION ---
    display.setCursor(0, 14);
    display.print("Shelf-Life: ");
    display.print(edgeResult.safeRemainingHours, 1);
    display.println(" hrs");

    display.setCursor(0, 26);
    display.print("Food Qual : ");
    display.print((int)edgeResult.qualityScorePct);
    display.println(" / 100");

    display.setCursor(0, 38);
    display.print("Decision: ");
    display.println(edgeResult.categoryLabel);

    display.setCursor(0, 50);
    display.setTextSize(1);
    display.println(edgeResult.recommendation);
  }

  display.display();
}

// ------------------------------------------------------------------------------
// 7. SENSOR READING (NON-BLOCKING SAFE)
// ------------------------------------------------------------------------------
void readSensors() {
  // 1. Read DS18B20 Temp Probe
  tempSensors.requestTemperatures();
  float val = tempSensors.getTempCByIndex(0);
  if (val != DEVICE_DISCONNECTED_C && val > -40.0 && val < 125.0) {
    foodTemperature = val;
  }

  // 2. Read MQ-135 Gas Sensor
  gasValue = analogRead(PIN_GAS_SENSOR);

  // 3. Read 50kg HX711 Load Cell
  if (scale.is_ready()) {
    float rawUnits = scale.get_units(1);
    if (rawUnits > 100.0) {
      foodWeight = 22.40 + (rawUnits - 8103.33) * 0.005;
    } else if (rawUnits >= 0.0 && rawUnits <= 50.0) {
      foodWeight = rawUnits;
    }
  }

  if (foodWeight < 0.0) foodWeight = 0.0;
  if (foodWeight > 50.0) foodWeight = 50.0;

  // 4. Track elapsed minutes since preparation
  elapsedMinutes = 30.0 + ((millis() - bootMillis) / 60000.0f);
}

// ------------------------------------------------------------------------------
// 8. SETUP & RUNTIME LOOP
// ------------------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(100);

  bootMillis = millis();

  // Configure Pin Modes
  pinMode(PIN_LED_YELLOW, OUTPUT);
  pinMode(PIN_LED_GREEN,  OUTPUT);
  pinMode(PIN_LED_RED,    OUTPUT);
  pinMode(PIN_BUZZER,     OUTPUT);
  pinMode(PIN_GAS_SENSOR, INPUT);

  // Initial Power Indicator
  digitalWrite(PIN_LED_YELLOW, HIGH);
  digitalWrite(PIN_LED_GREEN,  HIGH);
  digitalWrite(PIN_LED_RED,    LOW);
  digitalWrite(PIN_BUZZER,     LOW);

  // Initialize I2C and OLED
  Wire.begin(OLED_SDA, OLED_SCL);
  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    oledAvailable = true;
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(4, 12);
    display.println("AAPKA AAHAR IoT NODE");
    display.setCursor(4, 28);
    display.println("Trained Edge AI v1.0");
    display.setCursor(4, 44);
    display.println("Ready to simulate...");
    display.display();
    delay(1000);
  }

  // Initialize DS18B20
  tempSensors.begin();
  tempSensors.setResolution(11);

  // Initialize HX711 Load Cell
  scale.begin(PIN_HX711_DOUT, PIN_HX711_SCK);

  // Wi-Fi Connection (Non-blocking fallback for Wokwi)
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.println("================================================================");
  Serial.println(" AAPKA AAHAR — ESP32 EDGE AI SMART FOOD TELEMETRY NODE");
  Serial.println(" Trained on 10,000 Event Catering & Cold-Chain Records");
  Serial.println(" Ready for Wokwi Simulation!");
  Serial.println("================================================================");
}

void loop() {
  // 1. Read physical/simulated sensors
  readSensors();

  // 2. Execute Embedded Edge AI Machine Learning Inference
  edgeResult = predictFoodSafety(foodTemperature, (float)gasValue, foodWeight, elapsedMinutes);

  // 3. Actuate hardware indicators based on ML predictions
  updateIndicators();

  // 4. Update multi-screen OLED Display
  updateOledDisplay();

  // 5. Output real-time structured telemetry to Wokwi Serial Monitor
  Serial.printf("[EDGE AI: %-14s] Temp: %5.1f C | Gas: %4d | Wt: %4.1f kg (%3d meals) | Shelf-Life: %4.1fh | Qual: %3d%% | Rec: %s\n",
                edgeResult.categoryLabel,
                foodTemperature,
                gasValue,
                foodWeight,
                edgeResult.estimatedMeals,
                edgeResult.safeRemainingHours,
                (int)edgeResult.qualityScorePct,
                edgeResult.recommendation);

  delay(1000);
}
