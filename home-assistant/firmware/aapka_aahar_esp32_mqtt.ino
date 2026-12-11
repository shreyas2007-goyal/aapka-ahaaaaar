/*
===============================================================================
AAPKA AAHAR
ESP32 SMART FOOD RESCUE & COLD-CHAIN TELEMETRY NODE
LOCAL MQTT + HOME ASSISTANT INTEGRATION
===============================================================================

Hardware:
  ESP32 DevKit
  DS18B20
  MQ-135
  HX711 + 50kg load cell
  SSD1306 OLED
  Yellow LED
  Green LED
  Red LED
  Buzzer

Architecture:

  ESP32
      |
      | Wi-Fi
      |
      | MQTT
      v
  Mosquitto
      |
      v
  Home Assistant

IMPORTANT:
  - Edge AI remains on ESP32.
  - Home Assistant does NOT replace the Edge AI model.
  - No cloud service is required.
  - Existing GPIO assignments are preserved.
  - MQTT broker must be reachable on the local LAN.

===============================================================================
*/

// ============================================================================
// LIBRARIES
// ============================================================================

#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <HX711.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// Your existing Edge AI model.
// DO NOT replace this file.
// It must provide:
//
// EdgePrediction edgeResult;
// predictFoodSafety(...)
//
// and:
//
// SPOILAGE_SAFE
// SPOILAGE_MODERATE
// etc.
//
// If your actual header uses different names, keep your original model
// interface and adjust only the small adapter section below.
#include "edge_ai_model.h"


// ============================================================================
// 1. GPIO DEFINITIONS
// ============================================================================

#define PIN_LED_YELLOW   26
#define PIN_LED_GREEN    27
#define PIN_LED_RED      14
#define PIN_BUZZER       12

#define PIN_ONEWIRE_BUS   4
#define PIN_GAS_SENSOR   34

#define PIN_HX711_DOUT   18
#define PIN_HX711_SCK    19

#define OLED_SDA         21
#define OLED_SCL         22


// ============================================================================
// 2. DEVICE INFORMATION
// ============================================================================

const char* DEVICE_ID = "IOT-DL-001";
const char* BATCH_ID  = "AA-2026-00081";

const char* DEVICE_NAME = "Aapka Aahar ESP32";


// ============================================================================
// 3. WIFI CONFIGURATION
// ============================================================================
//
// IMPORTANT:
//
// Do NOT use Wokwi-GUEST for the real hardware.
//
// Put your actual local Wi-Fi credentials here.
//
// ============================================================================

const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";


// ============================================================================
// 4. MQTT CONFIGURATION
// ============================================================================
//
// IMPORTANT:
//
// MQTT_HOST must be the LOCAL IP address of the computer running
// Mosquitto.
//
// Example:
//
//   Windows PC = 192.168.1.100
//
// Then:
//
//   MQTT_HOST = "192.168.1.100"
//
// NEVER use:
//
//   localhost
//
// from the ESP32.
//
// "localhost" from the ESP32 means the ESP32 itself.
// ============================================================================

const char* MQTT_HOST = "192.168.1.100";

const uint16_t MQTT_PORT = 1883;


// Optional MQTT authentication.
// If your Mosquitto broker has no authentication:
//
// MQTT_USER = ""
// MQTT_PASSWORD = ""

const char* MQTT_USER     = "";
const char* MQTT_PASSWORD = "";


// ============================================================================
// 5. MQTT TOPICS
// ============================================================================

#define MQTT_BASE "aapka_aahar/IOT-DL-001"

String topicAvailability;
String topicTelemetry;

String topicTemperature;
String topicGas;
String topicWeight;
String topicMeals;
String topicQuality;
String topicShelfLife;
String topicElapsed;
String topicAIStatus;
String topicAICategory;
String topicRecommendation;


// ============================================================================
// 6. HARDWARE OBJECTS
// ============================================================================

OneWire oneWire(PIN_ONEWIRE_BUS);

DallasTemperature tempSensors(&oneWire);

HX711 scale;

WiFiClient wifiClient;

PubSubClient mqttClient(wifiClient);


// ============================================================================
// 7. OLED
// ============================================================================

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64

Adafruit_SSD1306 display(
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  &Wire,
  -1
);

bool oledAvailable = false;


// ============================================================================
// 8. SENSOR VARIABLES
// ============================================================================

float foodTemperature = 62.4;

float foodWeight = 22.40;

int gasValue = 2420;

float elapsedMinutes = 30.0;

unsigned long bootMillis = 0;


// ============================================================================
// 9. TIMERS
// ============================================================================

unsigned long lastSensorRead = 0;

unsigned long lastMQTTPublish = 0;

unsigned long lastMQTTConnectionAttempt = 0;

unsigned long lastOLEDUpdate = 0;

unsigned long lastAlertTime = 0;

const unsigned long SENSOR_INTERVAL = 1000;

const unsigned long MQTT_INTERVAL = 10000;

const unsigned long MQTT_RECONNECT_INTERVAL = 5000;

const unsigned long OLED_INTERVAL = 500;

const unsigned long ALERT_REPEAT_MS = 4000;


// ============================================================================
// 10. OLED PAGE
// ============================================================================

int oledPage = 0;

unsigned long lastPageFlip = 0;

const unsigned long OLED_PAGE_INTERVAL = 4000;


// ============================================================================
// 11. EDGE AI RESULT
// ============================================================================

EdgePrediction edgeResult;


// ============================================================================
// 12. TOPIC INITIALIZATION
// ============================================================================

void initializeTopics() {

  topicAvailability =
    String(MQTT_BASE) + "/availability";

  topicTelemetry =
    String(MQTT_BASE) + "/telemetry";

  topicTemperature =
    String(MQTT_BASE) + "/temperature";

  topicGas =
    String(MQTT_BASE) + "/gas";

  topicWeight =
    String(MQTT_BASE) + "/weight";

  topicMeals =
    String(MQTT_BASE) + "/meals";

  topicQuality =
    String(MQTT_BASE) + "/quality";

  topicShelfLife =
    String(MQTT_BASE) + "/shelf_life";

  topicElapsed =
    String(MQTT_BASE) + "/elapsed_minutes";

  topicAIStatus =
    String(MQTT_BASE) + "/ai_status";

  topicAICategory =
    String(MQTT_BASE) + "/ai_category";

  topicRecommendation =
    String(MQTT_BASE) + "/recommendation";
}


// ============================================================================
// 13. WIFI
// ============================================================================

void connectWiFi() {

  if (WiFi.status() == WL_CONNECTED) {
    return;
  }

  Serial.println();
  Serial.println("Connecting to local Wi-Fi...");

  WiFi.mode(WIFI_STA);

  WiFi.begin(
    WIFI_SSID,
    WIFI_PASSWORD
  );

  unsigned long start = millis();

  while (
    WiFi.status() != WL_CONNECTED &&
    millis() - start < 20000
  ) {

    delay(500);

    Serial.print(".");
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {

    Serial.println("Wi-Fi connected.");

    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());

    Serial.print("MQTT broker: ");
    Serial.println(MQTT_HOST);

  } else {

    Serial.println("Wi-Fi connection failed.");
  }
}


// ============================================================================
// 14. MQTT HOME ASSISTANT DISCOVERY
// ============================================================================
//
// Home Assistant MQTT Discovery automatically creates entities.
//
// This means you do NOT have to manually create every sensor in HA.
// ============================================================================

void publishDiscoverySensor(
  const char* objectId,
  const char* name,
  const String& stateTopic,
  const char* unit,
  const char* deviceClass,
  const char* icon
) {

  String topic =
    "homeassistant/sensor/" +
    String(DEVICE_ID) +
    "/" +
    String(objectId) +
    "/config";

  String payload = "{";

  payload += "\"name\":\"";
  payload += name;
  payload += "\",";

  payload += "\"unique_id\":\"";
  payload += DEVICE_ID;
  payload += "_";
  payload += objectId;
  payload += "\",";

  payload += "\"state_topic\":\"";
  payload += stateTopic;
  payload += "\",";

  payload += "\"availability_topic\":\"";
  payload += topicAvailability;
  payload += "\",";

  payload += "\"payload_available\":\"online\",";
  payload += "\"payload_not_available\":\"offline\",";

  payload += "\"device\":{";

  payload += "\"identifiers\":[\"";
  payload += DEVICE_ID;
  payload += "\"],";

  payload += "\"name\":\"";
  payload += DEVICE_NAME;
  payload += "\",";

  payload += "\"manufacturer\":\"Aapka Aahar\",";
  payload += "\"model\":\"ESP32 Edge AI Food Safety Node\"";

  payload += "},";

  if (strlen(unit) > 0) {

    payload += "\"unit_of_measurement\":\"";
    payload += unit;
    payload += "\",";
  }

  if (strlen(deviceClass) > 0) {

    payload += "\"device_class\":\"";
    payload += deviceClass;
    payload += "\",";
  }

  if (strlen(icon) > 0) {

    payload += "\"icon\":\"";
    payload += icon;
    payload += "\"";
  }

  payload += "}";

  mqttClient.publish(
    topic.c_str(),
    payload.c_str(),
    true
  );
}


// ============================================================================
// 15. TEXT SENSOR DISCOVERY
// ============================================================================

void publishDiscoveryTextSensor(
  const char* objectId,
  const char* name,
  const String& stateTopic,
  const char* icon
) {

  String topic =
    "homeassistant/sensor/" +
    String(DEVICE_ID) +
    "/" +
    String(objectId) +
    "/config";

  String payload = "{";

  payload += "\"name\":\"";
  payload += name;
  payload += "\",";

  payload += "\"unique_id\":\"";
  payload += DEVICE_ID;
  payload += "_";
  payload += objectId;
  payload += "\",";

  payload += "\"state_topic\":\"";
  payload += stateTopic;
  payload += "\",";

  payload += "\"availability_topic\":\"";
  payload += topicAvailability;
  payload += "\",";

  payload += "\"device\":{";

  payload += "\"identifiers\":[\"";
  payload += DEVICE_ID;
  payload += "\"],";

  payload += "\"name\":\"";
  payload += DEVICE_NAME;
  payload += "\",";

  payload += "\"manufacturer\":\"Aapka Aahar\",";
  payload += "\"model\":\"ESP32 Edge AI Food Safety Node\"";

  payload += "},";

  payload += "\"icon\":\"";
  payload += icon;
  payload += "\"";

  payload += "}";

  mqttClient.publish(
    topic.c_str(),
    payload.c_str(),
    true
  );
}


// ============================================================================
// 16. PUBLISH ALL HOME ASSISTANT DISCOVERY
// ============================================================================

void publishHomeAssistantDiscovery() {

  Serial.println();
  Serial.println("Publishing Home Assistant MQTT Discovery...");


  // Temperature
  publishDiscoverySensor(
    "temperature",
    "Aapka Aahar Temperature",
    topicTemperature,
    "°C",
    "temperature",
    "mdi:thermometer"
  );


  // Gas
  publishDiscoverySensor(
    "gas",
    "Aapka Aahar Gas",
    topicGas,
    "ADC",
    "",
    "mdi:chemical-weapon"
  );


  // Weight
  publishDiscoverySensor(
    "weight",
    "Aapka Aahar Food Weight",
    topicWeight,
    "kg",
    "weight",
    "mdi:scale"
  );


  // Meals
  publishDiscoverySensor(
    "meals",
    "Aapka Aahar Estimated Meals",
    topicMeals,
    "meals",
    "",
    "mdi:food"
  );


  // Quality
  publishDiscoverySensor(
    "quality",
    "Aapka Aahar Quality Score",
    topicQuality,
    "%",
    "",
    "mdi:quality-high"
  );


  // Shelf life
  publishDiscoverySensor(
    "shelf_life",
    "Aapka Aahar Safe Remaining",
    topicShelfLife,
    "h",
    "",
    "mdi:clock-outline"
  );


  // Elapsed
  publishDiscoverySensor(
    "elapsed",
    "Aapka Aahar Elapsed Time",
    topicElapsed,
    "min",
    "",
    "mdi:timer-outline"
  );


  // AI status
  publishDiscoveryTextSensor(
    "ai_status",
    "Aapka Aahar AI Status",
    topicAIStatus,
    "mdi:brain"
  );


  // AI category
  publishDiscoveryTextSensor(
    "ai_category",
    "Aapka Aahar AI Category",
    topicAICategory,
    "mdi:brain"
  );


  // Recommendation
  publishDiscoveryTextSensor(
    "recommendation",
    "Aapka Aahar Recommendation",
    topicRecommendation,
    "mdi:lightbulb-on"
  );


  Serial.println("Home Assistant discovery published.");
}


// ============================================================================
// 17. MQTT CONNECTION
// ============================================================================

bool connectMQTT() {

  if (mqttClient.connected()) {
    return true;
  }

  if (
    millis() - lastMQTTConnectionAttempt <
    MQTT_RECONNECT_INTERVAL
  ) {

    return false;
  }

  lastMQTTConnectionAttempt = millis();

  Serial.println("Connecting to local MQTT broker...");

  String clientId =
    String("AapkaAahar-") +
    String(DEVICE_ID) +
    "-" +
    String((uint32_t)ESP.getEfuseMac(), HEX);

  bool connected;

  if (strlen(MQTT_USER) > 0) {

    connected = mqttClient.connect(
      clientId.c_str(),
      MQTT_USER,
      MQTT_PASSWORD,
      topicAvailability.c_str(),
      0,
      true,
      "offline"
    );

  } else {

    connected = mqttClient.connect(
      clientId.c_str(),
      topicAvailability.c_str(),
      0,
      true,
      "offline"
    );
  }


  if (connected) {

    Serial.println("MQTT connected.");

    mqttClient.publish(
      topicAvailability.c_str(),
      "online",
      true
    );

    publishHomeAssistantDiscovery();

    return true;

  } else {

    Serial.print("MQTT connection failed. State = ");

    Serial.println(
      mqttClient.state()
    );

    return false;
  }
}


// ============================================================================
// 18. SENSOR READING
// ============================================================================

void readSensors() {

  // ----------------------------------------------------------
  // DS18B20
  // ----------------------------------------------------------

  tempSensors.requestTemperatures();

  float temperature =
    tempSensors.getTempCByIndex(0);

  if (
    temperature != DEVICE_DISCONNECTED_C &&
    temperature > -40.0 &&
    temperature < 125.0
  ) {

    foodTemperature = temperature;
  }


  // ----------------------------------------------------------
  // MQ-135
  // ----------------------------------------------------------

  gasValue =
    analogRead(PIN_GAS_SENSOR);


  // ----------------------------------------------------------
  // HX711
  // ----------------------------------------------------------

  if (scale.is_ready()) {

    float rawUnits =
      scale.get_units(1);

    /*
      IMPORTANT:

      This is the same calibration logic from your original sketch.

      You MUST calibrate the physical load cell before relying on
      the weight as a real measurement.

      Do not assume 8103.33 is correct for your physical hardware.
    */

    if (rawUnits > 100.0) {

      foodWeight =
        22.40 +
        (rawUnits - 8103.33) * 0.005;

    } else if (
      rawUnits >= 0.0 &&
      rawUnits <= 50.0
    ) {

      foodWeight = rawUnits;
    }
  }


  foodWeight =
    constrain(
      foodWeight,
      0.0,
      50.0
    );


  // ----------------------------------------------------------
  // ELAPSED TIME
  // ----------------------------------------------------------

  elapsedMinutes =
    30.0 +
    (
      (millis() - bootMillis) /
      60000.0f
    );
}


// ============================================================================
// 19. EDGE AI
// ============================================================================
//
// THIS IS YOUR EXISTING EDGE AI MODEL.
//
// Home Assistant does NOT calculate the prediction.
//
// ESP32 does it.
// ============================================================================

void runEdgeAI() {

  edgeResult =
    predictFoodSafety(
      foodTemperature,
      (float)gasValue,
      foodWeight,
      elapsedMinutes
    );
}


// ============================================================================
// 20. PHYSICAL INDICATORS
// ============================================================================

void updateIndicators() {

  // Power
  digitalWrite(
    PIN_LED_YELLOW,
    HIGH
  );


  // SAFE
  if (
    edgeResult.category ==
    SPOILAGE_SAFE
  ) {

    digitalWrite(
      PIN_LED_GREEN,
      HIGH
    );

    digitalWrite(
      PIN_LED_RED,
      LOW
    );

    digitalWrite(
      PIN_BUZZER,
      LOW
    );
  }


  // MODERATE
  else if (
    edgeResult.category ==
    SPOILAGE_MODERATE
  ) {

    bool blink =
      ((millis() / 500) % 2) == 0;

    digitalWrite(
      PIN_LED_GREEN,
      blink
    );

    digitalWrite(
      PIN_LED_RED,
      LOW
    );

    if (
      millis() - lastAlertTime >=
      ALERT_REPEAT_MS * 2
    ) {

      digitalWrite(
        PIN_BUZZER,
        HIGH
      );

      delay(50);

      digitalWrite(
        PIN_BUZZER,
        LOW
      );

      lastAlertTime =
        millis();
    }
  }


  // CRITICAL
  else {

    digitalWrite(
      PIN_LED_GREEN,
      LOW
    );

    digitalWrite(
      PIN_LED_RED,
      HIGH
    );

    if (
      millis() - lastAlertTime >=
      ALERT_REPEAT_MS
    ) {

      digitalWrite(
        PIN_BUZZER,
        HIGH
      );

      delay(120);

      digitalWrite(
        PIN_BUZZER,
        LOW
      );

      delay(80);

      digitalWrite(
        PIN_BUZZER,
        HIGH
      );

      delay(120);

      digitalWrite(
        PIN_BUZZER,
        LOW
      );

      lastAlertTime =
        millis();
    }
  }
}


// ============================================================================
// 21. OLED
// ============================================================================

void updateOLED() {

  if (!oledAvailable) {
    return;
  }


  if (
    millis() - lastPageFlip >
    OLED_PAGE_INTERVAL
  ) {

    oledPage =
      (oledPage + 1) % 2;

    lastPageFlip =
      millis();
  }


  display.clearDisplay();

  display.setTextColor(
    SSD1306_WHITE
  );

  display.setTextSize(1);

  display.setCursor(0,0);

  display.print(
    "AAPKA AAHAR [EDGE AI]"
  );

  display.drawLine(
    0,
    10,
    127,
    10,
    SSD1306_WHITE
  );


  if (oledPage == 0) {

    display.setCursor(0,14);

    display.print("Temp: ");

    display.print(
      foodTemperature,
      1
    );

    display.print("C");


    display.setCursor(0,26);

    display.print("Gas:  ");

    display.print(
      gasValue
    );


    display.setCursor(0,38);

    display.print("Load: ");

    display.print(
      foodWeight,
      1
    );

    display.print("kg");


    display.setCursor(0,50);

    display.print("AI: ");

    display.print(
      edgeResult.categoryLabel
    );

  } else {

    display.setCursor(0,14);

    display.print("Shelf: ");

    display.print(
      edgeResult.safeRemainingHours,
      1
    );

    display.print("h");


    display.setCursor(0,26);

    display.print("Quality: ");

    display.print(
      (int)edgeResult.qualityScorePct
    );

    display.print("%");


    display.setCursor(0,38);

    display.print("Meals: ");

    display.print(
      edgeResult.estimatedMeals
    );


    display.setCursor(0,50);

    display.print(
      edgeResult.recommendation
    );
  }


  display.display();
}


// ============================================================================
// 22. MQTT TELEMETRY
// ============================================================================

void publishTelemetry() {

  if (!mqttClient.connected()) {
    return;
  }


  // ----------------------------------------------------------
  // Individual sensor values
  // ----------------------------------------------------------

  mqttClient.publish(
    topicTemperature.c_str(),
    String(foodTemperature, 1).c_str(),
    true
  );


  mqttClient.publish(
    topicGas.c_str(),
    String(gasValue).c_str(),
    true
  );


  mqttClient.publish(
    topicWeight.c_str(),
    String(foodWeight, 1).c_str(),
    true
  );


  mqttClient.publish(
    topicMeals.c_str(),
    String(edgeResult.estimatedMeals).c_str(),
    true
  );


  mqttClient.publish(
    topicQuality.c_str(),
    String(
      (int)edgeResult.qualityScorePct
    ).c_str(),
    true
  );


  mqttClient.publish(
    topicShelfLife.c_str(),
    String(
      edgeResult.safeRemainingHours,
      1
    ).c_str(),
    true
  );


  mqttClient.publish(
    topicElapsed.c_str(),
    String(
      elapsedMinutes,
      1
    ).c_str(),
    true
  );


  // ----------------------------------------------------------
  // AI status
  // ----------------------------------------------------------

  mqttClient.publish(
    topicAIStatus.c_str(),
    edgeResult.categoryLabel,
    true
  );


  mqttClient.publish(
    topicAICategory.c_str(),
    edgeResult.categoryLabel,
    true
  );


  mqttClient.publish(
    topicRecommendation.c_str(),
    edgeResult.recommendation,
    true
  );


  // ----------------------------------------------------------
  // Combined telemetry JSON
  // ----------------------------------------------------------

  String json = "{";

  json += "\"device_id\":\"";
  json += DEVICE_ID;
  json += "\",";

  json += "\"batch_id\":\"";
  json += BATCH_ID;
  json += "\",";

  json += "\"temperature\":";
  json += String(foodTemperature,1);
  json += ",";

  json += "\"gas\":";
  json += String(gasValue);
  json += ",";

  json += "\"weight\":";
  json += String(foodWeight,1);
  json += ",";

  json += "\"estimated_meals\":";
  json += String(edgeResult.estimatedMeals);
  json += ",";

  json += "\"quality\":";
  json += String(
    (int)edgeResult.qualityScorePct
  );
  json += ",";

  json += "\"safe_remaining_hours\":";
  json += String(
    edgeResult.safeRemainingHours,
    1
  );
  json += ",";

  json += "\"elapsed_minutes\":";
  json += String(
    elapsedMinutes,
    1
  );
  json += ",";

  json += "\"ai_status\":\"";
  json += edgeResult.categoryLabel;
  json += "\",";

  json += "\"ai_category\":\"";
  json += edgeResult.categoryLabel;
  json += "\",";

  json += "\"recommendation\":\"";
  json += edgeResult.recommendation;
  json += "\"";

  json += "}";


  mqttClient.publish(
    topicTelemetry.c_str(),
    json.c_str(),
    true
  );


  // ----------------------------------------------------------
  // Serial monitor
  // ----------------------------------------------------------

  Serial.println();
  Serial.println(
    "================ TELEMETRY ================"
  );

  Serial.print("Device: ");
  Serial.println(DEVICE_ID);

  Serial.print("Batch: ");
  Serial.println(BATCH_ID);

  Serial.print("Temperature: ");
  Serial.print(foodTemperature,1);
  Serial.println(" C");

  Serial.print("Gas: ");
  Serial.println(gasValue);

  Serial.print("Weight: ");
  Serial.print(foodWeight,1);
  Serial.println(" kg");

  Serial.print("Meals: ");
  Serial.println(
    edgeResult.estimatedMeals
  );

  Serial.print("AI Status: ");
  Serial.println(
    edgeResult.categoryLabel
  );

  Serial.print("Quality: ");
  Serial.print(
    (int)edgeResult.qualityScorePct
  );
  Serial.println("%");

  Serial.print("Shelf Life: ");
  Serial.print(
    edgeResult.safeRemainingHours,
    1
  );
  Serial.println(" hours");

  Serial.print("Recommendation: ");
  Serial.println(
    edgeResult.recommendation
  );

  Serial.println(
    "============================================"
  );
}


// ============================================================================
// 23. SETUP
// ============================================================================

void setup() {

  Serial.begin(115200);

  delay(500);

  bootMillis =
    millis();


  // ----------------------------------------------------------
  // GPIO
  // ----------------------------------------------------------

  pinMode(
    PIN_LED_YELLOW,
    OUTPUT
  );

  pinMode(
    PIN_LED_GREEN,
    OUTPUT
  );

  pinMode(
    PIN_LED_RED,
    OUTPUT
  );

  pinMode(
    PIN_BUZZER,
    OUTPUT
  );

  pinMode(
    PIN_GAS_SENSOR,
    INPUT
  );


  // ----------------------------------------------------------
  // Initial indicators
  // ----------------------------------------------------------

  digitalWrite(
    PIN_LED_YELLOW,
    HIGH
  );

  digitalWrite(
    PIN_LED_GREEN,
    HIGH
  );

  digitalWrite(
    PIN_LED_RED,
    LOW
  );

  digitalWrite(
    PIN_BUZZER,
    LOW
  );


  // ----------------------------------------------------------
  // OLED
  // ----------------------------------------------------------

  Wire.begin(
    OLED_SDA,
    OLED_SCL
  );

  if (
    display.begin(
      SSD1306_SWITCHCAPVCC,
      0x3C
    )
  ) {

    oledAvailable = true;

    display.clearDisplay();

    display.setTextColor(
      SSD1306_WHITE
    );

    display.setTextSize(1);

    display.setCursor(4,12);

    display.println(
      "AAPKA AAHAR IoT NODE"
    );

    display.setCursor(4,28);

    display.println(
      "Edge AI + MQTT"
    );

    display.setCursor(4,44);

    display.println(
      "Starting..."
    );

    display.display();

    delay(1000);
  }


  // ----------------------------------------------------------
  // DS18B20
  // ----------------------------------------------------------

  tempSensors.begin();

  tempSensors.setResolution(11);


  // ----------------------------------------------------------
  // HX711
  // ----------------------------------------------------------

  scale.begin(
    PIN_HX711_DOUT,
    PIN_HX711_SCK
  );


  // ----------------------------------------------------------
  // MQTT topics
  // ----------------------------------------------------------

  initializeTopics();


  // ----------------------------------------------------------
  // MQTT broker
  // ----------------------------------------------------------

  mqttClient.setServer(
    MQTT_HOST,
    MQTT_PORT
  );

  mqttClient.setBufferSize(2048);


  // ----------------------------------------------------------
  // Wi-Fi
  // ----------------------------------------------------------

  connectWiFi();


  // ----------------------------------------------------------
  // Initial AI
  // ----------------------------------------------------------

  readSensors();

  runEdgeAI();


  Serial.println();
  Serial.println(
    "=============================================="
  );

  Serial.println(
    "AAPKA AAHAR ESP32 LOCAL MQTT NODE"
  );

  Serial.println(
    "Edge AI remains on ESP32"
  );

  Serial.println(
    "Home Assistant integration enabled"
  );

  Serial.println(
    "=============================================="
  );
}


// ============================================================================
// 24. MAIN LOOP
// ============================================================================

void loop() {

  // ----------------------------------------------------------
  // Wi-Fi
  // ----------------------------------------------------------

  if (
    WiFi.status() != WL_CONNECTED
  ) {

    connectWiFi();
  }


  // ----------------------------------------------------------
  // MQTT
  // ----------------------------------------------------------

  if (
    WiFi.status() == WL_CONNECTED
  ) {

    if (!mqttClient.connected()) {

      connectMQTT();

    } else {

      mqttClient.loop();
    }
  }


  // ----------------------------------------------------------
  // Sensor + AI processing
  // ----------------------------------------------------------

  if (
    millis() - lastSensorRead >=
    SENSOR_INTERVAL
  ) {

    lastSensorRead =
      millis();

    readSensors();

    runEdgeAI();

    updateIndicators();
  }


  // ----------------------------------------------------------
  // OLED
  // ----------------------------------------------------------

  if (
    millis() - lastOLEDUpdate >=
    OLED_INTERVAL
  ) {

    lastOLEDUpdate =
      millis();

    updateOLED();
  }


  // ----------------------------------------------------------
  // MQTT telemetry
  // ----------------------------------------------------------

  if (
    mqttClient.connected() &&
    millis() - lastMQTTPublish >=
    MQTT_INTERVAL
  ) {

    lastMQTTPublish =
      millis();

    publishTelemetry();
  }


  delay(10);
}