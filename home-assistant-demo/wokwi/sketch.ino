/* ==============================================================================
 * AAPKA AAHAR — 100% LOCAL WOKWI ESP32 SIMULATION + MQTT + HOME ASSISTANT
 * Architecture: Wokwi ESP32 -> Local Wi-Fi / MQTT -> Mosquitto -> Home Assistant
 *
 * Microcontroller : ESP32 DevKit V1 (Wokwi Simulated)
 * Sensors         : DS18B20 (Temp), MQ-135 (Gas), HX711 (50kg Scale), SSD1306 OLED
 * Actuators       : Yellow LED (Power), Green LED (Safe), Red LED (Alert), Buzzer
 * Intelligence    : Embedded Edge AI TinyML Model (10,000 Records Trained)
 * ============================================================================== */

#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <HX711.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>
#include "edge_ai_model.h"

// ------------------------------------------------------------------------------
// 1. PIN DEFINITIONS (Preserved Exactly)
// ------------------------------------------------------------------------------
#define PIN_LED_YELLOW  26    // Yellow LED: Power / System ON
#define PIN_LED_GREEN   27    // Green LED: SAFE Status
#define PIN_LED_RED     14    // Red LED: ALERT Status
#define PIN_BUZZER      12    // Active / Tone Buzzer

#define PIN_ONEWIRE_BUS  4    // DS18B20 1-Wire Digital Bus
#define PIN_GAS_SENSOR  34    // MQ-135 Analog In (ADC1_CH6)

#define PIN_HX711_DOUT  18    // 50kg Load Cell DT
#define PIN_HX711_SCK   19    // 50kg Load Cell SCK

#define OLED_SDA        21    // I2C SDA
#define OLED_SCL        22    // I2C SCL

// ------------------------------------------------------------------------------
// 2. DEVICE & MQTT CONFIGURATION
// ------------------------------------------------------------------------------
const char* DEVICE_ID   = "IOT-DL-001";
const char* BATCH_ID    = "AA-2026-00081";
const char* DEVICE_NAME = "Aapka Aahar ESP32";

// Wokwi Simulated Wi-Fi
const char* WIFI_SSID     = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

// MQTT Broker Configuration
// For Wokwi Bridge or Local LAN:
const char* MQTT_HOST = "10.87.59.183";  // Host PC LAN IP
const uint16_t MQTT_PORT = 1883;

// MQTT Topics
#define TOPIC_BASE "aapka_aahar/IOT-DL-001"
const char* TOPIC_AVAILABILITY   = TOPIC_BASE "/availability";
const char* TOPIC_TELEMETRY      = TOPIC_BASE "/telemetry";
const char* TOPIC_TEMP           = TOPIC_BASE "/temperature";
const char* TOPIC_GAS            = TOPIC_BASE "/gas";
const char* TOPIC_WEIGHT         = TOPIC_BASE "/weight";
const char* TOPIC_MEALS          = TOPIC_BASE "/meals";
const char* TOPIC_QUALITY        = TOPIC_BASE "/quality";
const char* TOPIC_SHELF_LIFE     = TOPIC_BASE "/shelf_life";
const char* TOPIC_ELAPSED        = TOPIC_BASE "/elapsed_minutes";
const char* TOPIC_AI_STATUS      = TOPIC_BASE "/ai_status";
const char* TOPIC_AI_CAT         = TOPIC_BASE "/ai_category";
const char* TOPIC_RECOMMENDATION = TOPIC_BASE "/recommendation";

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

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

// Sensor values
float foodTemperature = 62.4f;
float foodWeight      = 22.40f;
int   gasValue        = 2420;
float elapsedMinutes  = 30.0f;
unsigned long bootMillis = 0;

// Edge AI Prediction Output
EdgePrediction edgeResult;

// Timers
unsigned long lastSensorReadTime  = 0;
unsigned long lastMqttPublishTime = 0;
unsigned long lastOledFlipTime    = 0;
unsigned long lastMqttRetryTime   = 0;
int oledPage = 0;

// ------------------------------------------------------------------------------
// 4. FUNCTION DECLARATIONS
// ------------------------------------------------------------------------------
void setupWiFi();
void connectMQTT();
void publishHomeAssistantDiscovery();
void publishTelemetry();
void readSensors();
void updateActuators();
void updateOLED();

// ------------------------------------------------------------------------------
// 5. SETUP
// ------------------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("\n=======================================================");
  Serial.println("  AAPKA AAHAR — WOKWI ESP32 + MQTT + HOME ASSISTANT");
  Serial.println("  100% Local • Edge AI Food Rescue Orchestrator");
  Serial.println("=======================================================");

  // Pin modes
  pinMode(PIN_LED_YELLOW, OUTPUT);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);

  // Initial actuator state: Power LED ON
  digitalWrite(PIN_LED_YELLOW, HIGH);
  digitalWrite(PIN_LED_GREEN, LOW);
  digitalWrite(PIN_LED_RED, LOW);
  digitalWrite(PIN_BUZZER, LOW);

  // Initialize DS18B20
  tempSensors.begin();
  tempSensors.setResolution(10);

  // Initialize HX711 Load Cell
  scale.begin(PIN_HX711_DOUT, PIN_HX711_SCK);
  scale.set_scale(420.0f); // Standard calibration factor for 50kg load cell

  // Initialize I2C OLED
  Wire.begin(OLED_SDA, OLED_SCL);
  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    oledAvailable = true;
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(10, 10);
    display.println(F("AAPKA AAHAR"));
    display.setCursor(10, 26);
    display.println(F("IoT Edge AI Node"));
    display.setCursor(10, 42);
    display.println(F("Connecting..."));
    display.display();
  }

  // Setup Wi-Fi & MQTT
  setupWiFi();
  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setBufferSize(1024);

  bootMillis = millis();
  Serial.println(F("[SYSTEM] Initialization complete. Running Edge AI engine..."));
}

// ------------------------------------------------------------------------------
// 6. MAIN LOOP
// ------------------------------------------------------------------------------
void loop() {
  unsigned long now = millis();

  // Keep MQTT connection alive
  if (WiFi.status() == WL_CONNECTED) {
    if (!mqttClient.connected()) {
      if (now - lastMqttRetryTime > 5000) {
        lastMqttRetryTime = now;
        connectMQTT();
      }
    } else {
      mqttClient.loop();
    }
  }

  // 1. Read Sensors & Run Edge AI (every 1 second)
  if (now - lastSensorReadTime >= 1000) {
    lastSensorReadTime = now;
    readSensors();

    // EXECUTE EMBEDDED EDGE AI (C++ TinyML Engine on ESP32)
    edgeResult = predictFoodSafety(foodTemperature, (float)gasValue, foodWeight, elapsedMinutes);

    // Update physical hardware indicators based on Edge AI result
    updateActuators();
  }

  // 2. Publish MQTT Telemetry (every 5 seconds)
  if (now - lastMqttPublishTime >= 5000) {
    lastMqttPublishTime = now;
    if (mqttClient.connected()) {
      publishTelemetry();
    }
  }

  // 3. Update OLED Display (every 2.5 seconds per page)
  if (now - lastOledFlipTime >= 2500) {
    lastOledFlipTime = now;
    oledPage = (oledPage + 1) % 2;
    updateOLED();
  }

  delay(20);
}

// ------------------------------------------------------------------------------
// 7. SENSOR ACQUISITION & TELEMETRY
// ------------------------------------------------------------------------------
void readSensors() {
  // Read DS18B20 Temperature
  tempSensors.requestTemperatures();
  float t = tempSensors.getTempCByIndex(0);
  if (t > -55.0f && t < 125.0f) {
    foodTemperature = t;
  }

  // Read MQ-135 Gas Sensor
  int rawGas = analogRead(PIN_GAS_SENSOR);
  if (rawGas > 0) {
    gasValue = rawGas;
  }

  // Read HX711 Weight
  if (scale.is_ready()) {
    long reading = scale.get_units(1);
    if (reading > 0) {
      foodWeight = reading / 1000.0f; // grams to kg
    }
  }

  // Elapsed time calculation
  elapsedMinutes = (millis() - bootMillis) / 60000.0f + 30.0f; // offset with base preparation time
}

// ------------------------------------------------------------------------------
// 8. PHYSICAL LED & BUZZER CONTROLLER (Step 9)
// ------------------------------------------------------------------------------
void updateActuators() {
  // Yellow LED is always ON (System Power Indicator)
  digitalWrite(PIN_LED_YELLOW, HIGH);

  if (edgeResult.category == SPOILAGE_SAFE) {
    // SAFE: Green LED ON, Red LED OFF, Buzzer OFF
    digitalWrite(PIN_LED_GREEN, HIGH);
    digitalWrite(PIN_LED_RED, LOW);
    digitalWrite(PIN_BUZZER, LOW);
  } 
  else if (edgeResult.category == SPOILAGE_MODERATE) {
    // WARNING: Green LED Blinking, Red LED OFF, Buzzer Warning Chirp
    static bool blinkState = false;
    blinkState = !blinkState;
    digitalWrite(PIN_LED_GREEN, blinkState ? HIGH : LOW);
    digitalWrite(PIN_LED_RED, LOW);

    // Chirp buzzer briefly
    if (blinkState) {
      tone(PIN_BUZZER, 1800, 80);
    } else {
      noTone(PIN_BUZZER);
    }
  } 
  else {
    // CRITICAL ALERT: Green LED OFF, Red LED ON, Continuous Buzzer Alarm
    digitalWrite(PIN_LED_GREEN, LOW);
    digitalWrite(PIN_LED_RED, HIGH);
    tone(PIN_BUZZER, 2400, 200);
  }
}

// ------------------------------------------------------------------------------
// 9. OLED DISPLAY RENDERING
// ------------------------------------------------------------------------------
void updateOLED() {
  if (!oledAvailable) return;
  display.clearDisplay();

  if (oledPage == 0) {
    // Page 1: Telemetry Data
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.print(F("AAPKA AAHAR - IOT"));

    display.setCursor(0, 14);
    display.print(F("Temp : "));
    display.print(foodTemperature, 1);
    display.print(F(" C"));

    display.setCursor(0, 26);
    display.print(F("Gas  : "));
    display.print(gasValue);
    display.print(F(" ADC"));

    display.setCursor(0, 38);
    display.print(F("Weight: "));
    display.print(foodWeight, 1);
    display.print(F(" kg"));

    display.setCursor(0, 50);
    display.print(F("Meals : ~"));
    display.print(edgeResult.estimatedMeals);
  } else {
    // Page 2: Edge AI Classification Results
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.print(F("EDGE AI INFERENCE"));

    display.setCursor(0, 14);
    display.print(F("Status : "));
    display.print(edgeResult.categoryLabel);

    display.setCursor(0, 26);
    display.print(F("Fresh% : "));
    display.print(edgeResult.qualityScorePct, 0);
    display.print(F(" %"));

    display.setCursor(0, 38);
    display.print(F("SafeHr : "));
    display.print(edgeResult.safeRemainingHours, 1);
    display.print(F(" hrs"));

    display.setCursor(0, 50);
    display.print(edgeResult.recommendation);
  }

  display.display();
}

// ------------------------------------------------------------------------------
// 10. WI-FI & MQTT CLIENT
// ------------------------------------------------------------------------------
void setupWiFi() {
  Serial.print(F("[WIFI] Connecting to "));
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(300);
    Serial.print(F("."));
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(F("\n[WIFI] Connected. IP: "));
    Serial.println(WiFi.localIP());
  } else {
    Serial.println(F("\n[WIFI] Running in offline simulation mode."));
  }
}

void connectMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;

  Serial.print(F("[MQTT] Connecting to broker at "));
  Serial.print(MQTT_HOST);
  Serial.print(F(":"));
  Serial.println(MQTT_PORT);

  // Last Will and Testament: if connection drops, broker marks device "offline"
  if (mqttClient.connect(DEVICE_ID, TOPIC_AVAILABILITY, 1, true, "offline")) {
    Serial.println(F("[MQTT] Connected! Publishing discovery & online status..."));

    // Publish availability: online
    mqttClient.publish(TOPIC_AVAILABILITY, "online", true);

    // Publish Home Assistant Auto-Discovery configurations
    publishHomeAssistantDiscovery();
  } else {
    Serial.print(F("[MQTT] Failed, rc="));
    Serial.println(mqttClient.state());
  }
}

// ------------------------------------------------------------------------------
// 11. HOME ASSISTANT MQTT AUTO-DISCOVERY (Step 7 & 10)
// ------------------------------------------------------------------------------
void publishDiscoveryEntity(const char* id, const char* name, const char* topic, const char* unit, const char* devClass, const char* icon) {
  char discoveryTopic[128];
  snprintf(discoveryTopic, sizeof(discoveryTopic), "homeassistant/sensor/%s/%s/config", DEVICE_ID, id);

  StaticJsonDocument<512> doc;
  doc["name"] = name;
  char uniqueId[64];
  snprintf(uniqueId, sizeof(uniqueId), "%s_%s", DEVICE_ID, id);
  doc["unique_id"] = uniqueId;
  doc["state_topic"] = topic;
  doc["availability_topic"] = TOPIC_AVAILABILITY;
  doc["payload_available"] = "online";
  doc["payload_not_available"] = "offline";

  if (strlen(unit) > 0) doc["unit_of_measurement"] = unit;
  if (strlen(devClass) > 0) doc["device_class"] = devClass;
  if (strlen(icon) > 0) doc["icon"] = icon;

  JsonObject dev = doc.createNestedObject("device");
  JsonArray ids = dev.createNestedArray("identifiers");
  ids.add(DEVICE_ID);
  dev["name"] = DEVICE_NAME;
  dev["manufacturer"] = "Aapka Aahar";
  dev["model"] = "ESP32 Edge AI Food Safety Node";

  char buffer[512];
  serializeJson(doc, buffer);
  mqttClient.publish(discoveryTopic, buffer, true);
}

void publishHomeAssistantDiscovery() {
  publishDiscoveryEntity("temperature", "Aapka Aahar Temperature", TOPIC_TEMP, "°C", "temperature", "mdi:thermometer");
  publishDiscoveryEntity("gas", "Aapka Aahar Gas", TOPIC_GAS, "ADC", "", "mdi:molecule");
  publishDiscoveryEntity("weight", "Aapka Aahar Food Weight", TOPIC_WEIGHT, "kg", "weight", "mdi:scale");
  publishDiscoveryEntity("meals", "Aapka Aahar Estimated Meals", TOPIC_MEALS, "meals", "", "mdi:food");
  publishDiscoveryEntity("quality", "Aapka Aahar Quality Score", TOPIC_QUALITY, "%", "", "mdi:shield-check");
  publishDiscoveryEntity("shelf_life", "Aapka Aahar Safe Remaining", TOPIC_SHELF_LIFE, "hours", "duration", "mdi:clock-outline");
  publishDiscoveryEntity("elapsed_minutes", "Aapka Aahar Elapsed Time", TOPIC_ELAPSED, "min", "", "mdi:timer-sand");
  publishDiscoveryEntity("ai_status", "Aapka Aahar AI Status", TOPIC_AI_STATUS, "", "", "mdi:brain");
  publishDiscoveryEntity("ai_category", "Aapka Aahar AI Category", TOPIC_AI_CAT, "", "", "mdi:tag");
  publishDiscoveryEntity("recommendation", "Aapka Aahar Recommendation", TOPIC_RECOMMENDATION, "", "", "mdi:lightbulb-alert");
}

// ------------------------------------------------------------------------------
// 12. TELEMETRY PUBLISHER
// ------------------------------------------------------------------------------
void publishTelemetry() {
  char buf[32];

  // Individual topic states
  dtostrf(foodTemperature, 4, 1, buf);
  mqttClient.publish(TOPIC_TEMP, buf, true);

  snprintf(buf, sizeof(buf), "%d", gasValue);
  mqttClient.publish(TOPIC_GAS, buf, true);

  dtostrf(foodWeight, 4, 2, buf);
  mqttClient.publish(TOPIC_WEIGHT, buf, true);

  snprintf(buf, sizeof(buf), "%d", edgeResult.estimatedMeals);
  mqttClient.publish(TOPIC_MEALS, buf, true);

  dtostrf(edgeResult.qualityScorePct, 4, 1, buf);
  mqttClient.publish(TOPIC_QUALITY, buf, true);

  dtostrf(edgeResult.safeRemainingHours, 4, 1, buf);
  mqttClient.publish(TOPIC_SHELF_LIFE, buf, true);

  dtostrf(elapsedMinutes, 4, 1, buf);
  mqttClient.publish(TOPIC_ELAPSED, buf, true);

  mqttClient.publish(TOPIC_AI_STATUS, edgeResult.categoryLabel, true);
  mqttClient.publish(TOPIC_AI_CAT, edgeResult.categoryLabel, true);
  mqttClient.publish(TOPIC_RECOMMENDATION, edgeResult.recommendation, true);

  // Full JSON telemetry bundle
  StaticJsonDocument<512> doc;
  doc["device_id"] = DEVICE_ID;
  doc["batch_id"] = BATCH_ID;
  doc["temperature_c"] = foodTemperature;
  doc["gas_adc"] = gasValue;
  doc["weight_kg"] = foodWeight;
  doc["meals"] = edgeResult.estimatedMeals;
  doc["elapsed_min"] = elapsedMinutes;
  doc["ai_status"] = edgeResult.categoryLabel;
  doc["quality_pct"] = edgeResult.qualityScorePct;
  doc["safe_hours"] = edgeResult.safeRemainingHours;
  doc["recommendation"] = edgeResult.recommendation;

  char jsonBuf[512];
  serializeJson(doc, jsonBuf);
  mqttClient.publish(TOPIC_TELEMETRY, jsonBuf, false);

  Serial.print(F("[TELEMETRY] Published: Temp="));
  Serial.print(foodTemperature, 1);
  Serial.print(F("C | Gas="));
  Serial.print(gasValue);
  Serial.print(F(" | AI="));
  Serial.print(edgeResult.categoryLabel);
  Serial.print(F(" ("));
  Serial.print(edgeResult.qualityScorePct, 0);
  Serial.println(F("%)"));
}
