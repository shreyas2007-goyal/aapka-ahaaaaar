"use client";

import React, { useState, useMemo } from "react";
import { useLanguage } from "../../lib/i18n";
import {
  Cpu,
  Thermometer,
  Scale,
  Wifi,
  Radio,
  Activity,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Server,
  Info,
  Sliders,
  Volume2,
  VolumeX,
  Copy,
  ExternalLink,
  Check,
  Zap,
} from "lucide-react";

interface SensorNode {
  id: string;
  name: string;
  hardware: string;
  sensorType: string;
  pinMapping: string;
  currentValue: string;
  rawValue: number;
  unit: string;
  rssi: number;
  packetsReceived: number;
  lastHeartbeat: string;
  connectionState: "ONLINE" | "OFFLINE" | "STALE";
  operationalStatus: "SAFE CONDITION" | "WARNING" | "CRITICAL" | "NO SENSOR DATA";
}

export const MonitoringModule: React.FC = () => {
  const { language } = useLanguage();
  const hi = language === "hi";

  // Broker & Telemetry Config
  const [brokerStatus] = useState<"CONNECTED" | "DISCONNECTED">("CONNECTED");
  const [mqttHost] = useState("tcp://127.0.0.1:1883");
  const [mqttTopic] = useState("apna_aahar/kitchen/telemetry");
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());

  // Interactive Live Simulation Controls
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [simMode, setSimMode] = useState<"HOT_HOLDING" | "COLD_STORAGE">("HOT_HOLDING");
  const [simTemp, setSimTemp] = useState<number>(63.8); // DS18B20 °C
  const [simWeight, setSimWeight] = useState<number>(45.2); // HX711 kg
  const [simGasPpm, setSimGasPpm] = useState<number>(210); // MQ-4 ppm
  const [simHumidity, setSimHumidity] = useState<number>(54); // DHT22 %
  const [copiedWokwi, setCopiedWokwi] = useState<boolean>(false);

  // Derive Evaluation & LED States
  // Hot holding: Safe >= 60°C, Warning 50-59.9°C, Critical < 50°C
  // Cold storage: Safe <= 4.0°C, Warning 4.1-7.0°C, Critical > 7.0°C
  const tempStatus = useMemo((): "SAFE CONDITION" | "WARNING" | "CRITICAL" => {
    if (simMode === "HOT_HOLDING") {
      if (simTemp >= 60.0) return "SAFE CONDITION";
      if (simTemp >= 50.0) return "WARNING";
      return "CRITICAL";
    } else {
      if (simTemp <= 4.0) return "SAFE CONDITION";
      if (simTemp <= 7.0) return "WARNING";
      return "CRITICAL";
    }
  }, [simMode, simTemp]);

  const gasStatus = useMemo((): "SAFE CONDITION" | "WARNING" | "CRITICAL" => {
    if (simGasPpm < 400) return "SAFE CONDITION";
    if (simGasPpm <= 800) return "WARNING";
    return "CRITICAL";
  }, [simGasPpm]);

  // Overall LED Status:
  const isCritical = tempStatus === "CRITICAL" || gasStatus === "CRITICAL";
  const isWarning = !isCritical && (tempStatus === "WARNING" || gasStatus === "WARNING");
  const isSafe = !isCritical && !isWarning;

  // Active Simulated Nodes
  const sensors: SensorNode[] = useMemo(() => [
    {
      id: "NODE-01",
      name: simMode === "HOT_HOLDING" ? "Hot Holding Steam Table Probe" : "Cold Storage Chiller Probe",
      hardware: "ESP32-WROOM-32 (wokwi-esp32-devkit-v1)",
      sensorType: "DS18B20 1-Wire Digital Probe (wokwi-ds18b20)",
      pinMapping: "GPIO 4 (1-Wire Bus, 4.7kΩ pull-up)",
      currentValue: `${simTemp.toFixed(1)}°C`,
      rawValue: simTemp,
      unit: "°C",
      rssi: -58,
      packetsReceived: 2842,
      lastHeartbeat: "Live (Simulated)",
      connectionState: "ONLINE",
      operationalStatus: tempStatus,
    },
    {
      id: "NODE-02",
      name: "Surplus Food Staging Platform Scale",
      hardware: "ESP32 + HX711 (wokwi-hx711)",
      sensorType: "4x 50kg Strain Gauge Load Cells (wokwi-loadcell)",
      pinMapping: "DT: GPIO 16, SCK: GPIO 4",
      currentValue: `${simWeight.toFixed(1)}`,
      rawValue: simWeight,
      unit: "kg",
      rssi: -52,
      packetsReceived: 3102,
      lastHeartbeat: "Live (Simulated)",
      connectionState: "ONLINE",
      operationalStatus: "SAFE CONDITION",
    },
    {
      id: "NODE-03",
      name: "Biogas & Decomposition Gas Monitor",
      hardware: "ESP32 ADC1 (wokwi-gas-sensor)",
      sensorType: "MQ-4 Methane / Alcohol Sensor",
      pinMapping: "GPIO 34 (ADC1_CH6 Analog)",
      currentValue: `${simGasPpm}`,
      rawValue: simGasPpm,
      unit: "ppm",
      rssi: -55,
      packetsReceived: 1890,
      lastHeartbeat: "Live (Simulated)",
      connectionState: "ONLINE",
      operationalStatus: gasStatus,
    },
    {
      id: "NODE-04",
      name: "Storeroom Ambient Climate Monitor",
      hardware: "ESP32-WROOM-32 (wokwi-dht22)",
      sensorType: "DHT22 Digital Temp & Humidity",
      pinMapping: "GPIO 15 (Single-Bus Digital)",
      currentValue: `24.2°C / ${simHumidity}% RH`,
      rawValue: simHumidity,
      unit: "%",
      rssi: -61,
      packetsReceived: 2190,
      lastHeartbeat: "Live (Simulated)",
      connectionState: "ONLINE",
      operationalStatus: simHumidity > 80 ? "WARNING" : "SAFE CONDITION",
    },
    {
      id: "NODE-05",
      name: "In-Transit Mobile Cooler #08",
      hardware: "ESP32-SIM800L Cellular",
      sensorType: "DS18B20 + GPS NEO-6M",
      pinMapping: "UART2 (GPIO 16/17)",
      currentValue: "—",
      rawValue: 0,
      unit: "°C",
      rssi: 0,
      packetsReceived: 0,
      lastHeartbeat: "18m ago",
      connectionState: "OFFLINE",
      operationalStatus: "NO SENSOR DATA",
    },
  ], [simMode, simTemp, tempStatus, simWeight, simGasPpm, gasStatus, simHumidity]);

  const wokwiDiagramJson = JSON.stringify({
    version: 1,
    author: "Apna Aahar SIH Team",
    editor: "wokwi",
    parts: [
      { type: "wokwi-esp32-devkit-v1", id: "esp", top: 0, left: 0, attrs: {} },
      { type: "wokwi-ds18b20", id: "temp1", top: -100, left: 150, attrs: {} },
      { type: "wokwi-hx711", id: "scale1", top: 120, left: 160, attrs: {} },
      { type: "wokwi-dht22", id: "dht1", top: -100, left: -150, attrs: {} },
      { type: "wokwi-gas-sensor", id: "gas1", top: 120, left: -150, attrs: {} },
      { type: "wokwi-led", id: "led_green", top: -60, left: 0, attrs: { color: "green" } },
      { type: "wokwi-led", id: "led_yellow", top: -60, left: 30, attrs: { color: "yellow" } },
      { type: "wokwi-led", id: "led_red", top: -60, left: 60, attrs: { color: "red" } },
      { type: "wokwi-buzzer", id: "bz1", top: -60, left: 90, attrs: {} },
      { type: "wokwi-ssd1306", id: "oled", top: -140, left: 0, attrs: {} },
    ],
    connections: [
      [ "esp:TX", "$serialMonitor:RX", "", [] ],
      [ "esp:RX", "$serialMonitor:TX", "", [] ],
      [ "esp:4", "temp1:DAT", "green", [ "v0" ] ],
      [ "esp:3V3", "temp1:VCC", "red", [ "v0" ] ],
      [ "esp:GND.1", "temp1:GND", "black", [ "v0" ] ],
      [ "esp:16", "scale1:DT", "blue", [ "v0" ] ],
      [ "esp:4", "scale1:SCK", "orange", [ "v0" ] ],
      [ "esp:15", "dht1:SDA", "yellow", [ "v0" ] ],
      [ "esp:34", "gas1:AOUT", "purple", [ "v0" ] ],
      [ "esp:25", "led_green:A", "green", [ "v0" ] ],
      [ "esp:26", "led_yellow:A", "yellow", [ "v0" ] ],
      [ "esp:27", "led_red:A", "red", [ "v0" ] ],
      [ "esp:14", "bz1:2", "red", [ "v0" ] ],
    ]
  }, null, 2);

  const handleCopyWokwi = () => {
    navigator.clipboard.writeText(wokwiDiagramJson);
    setCopiedWokwi(true);
    setTimeout(() => setCopiedWokwi(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                {hi ? "मॉड्यूल: आईओटी हार्डवेयर एवं टेलीमेट्री" : "MODULE: IOT HARDWARE MONITORING & SENSOR TELEMETRY"}
              </span>
              <span className="text-xs text-slate-500 font-mono">PROTOCOL: MQTT v3.1.1 OVER TCP</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {hi ? "आईओटी सेंसर नेटवर्क एवं एज हार्डवेयर स्टेशन" : "IoT Sensor Network & Edge Hardware Station"}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              {hi
                ? "ईएसपी32 एज नोड्स, लोड सेल और डिजिटल तापमान प्रोब से वास्तविक समय टेलीमेट्री स्ट्रीम।"
                : "Live telemetry stream from ESP32 edge nodes, load cell strain gauges, and digital temperature probes."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSimulating((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                isSimulating
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs"
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isSimulating ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
              {isSimulating ? (hi ? "लाइव सिमुलेशन सक्रिय" : "Live Simulation Active") : (hi ? "सिमुलेशन प्रारंभ करें" : "Start Simulation")}
            </button>

            <div className="text-right text-xs">
              <div className="text-slate-500">Broker Telemetry Status</div>
              <div className="flex items-center gap-1.5 font-mono text-emerald-700 font-semibold justify-end">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                {brokerStatus} (1883)
              </div>
            </div>

            <button
              onClick={() => setLastRefreshed(new Date().toLocaleTimeString())}
              className="p-2 border border-slate-300 rounded hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              title="Poll Sensor Nodes"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* MQTT Connection Strip */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600">
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-slate-500" />
            <span>Broker: <strong>{mqttHost}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-blue-700" />
            <span>Topic: <strong>{mqttTopic}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Last Sync: {lastRefreshed}</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🎮 LIVE WOKWI HARDWARE CIRCUIT SIMULATOR BENCH                             */}
      {/* ========================================================================= */}
      {isSimulating && (
        <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-950/80 border border-blue-800/80 text-blue-400">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white tracking-tight">
                    {hi ? "Wokwi लाइव हार्डवेयर सिमुलेटर एवं एलईडी टेस्टबेंच" : "Wokwi Live Hardware Simulation & Circuit Bench"}
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-900/60 text-blue-300 border border-blue-700 rounded-full">
                    ESP32-WROOM-32
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {hi
                    ? "स्लाइडर बदलें: हार्डवेयर सेंसर मान बदलते ही एलईडी बल्ब का रंग (हरा/पीला/लाल) तुरंत बदलेगा।"
                    : "Change sensor values below: LED indicator lights (Green/Yellow/Red) and acoustic buzzer respond in real-time."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyWokwi}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedWokwi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedWokwi ? "Copied JSON!" : "Copy diagram.json"}
              </button>
              <a
                href="https://wokwi.com/projects/new/esp32"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Wokwi Simulator</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col (5 cols): Visualized Hardware PCB Board with Glowing LEDs */}
            <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  ESP32 Microcontroller Board
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/80">
                  3.3V POWER ON
                </span>
              </div>

              {/* Physical Status LEDs Panel */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <span className="text-[11px] font-mono text-slate-400 uppercase block tracking-wider">
                  Physical Hardware Status LEDs (GPIO 25, 26, 27)
                </span>

                <div className="grid grid-cols-3 gap-3 text-center pt-1">
                  {/* Green LED (GPIO 25) */}
                  <div className="flex flex-col items-center space-y-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isSafe
                          ? "bg-emerald-500 shadow-[0_0_28px_#10b981] border-2 border-emerald-200 scale-105"
                          : "bg-emerald-950/40 border border-emerald-900/50 opacity-25"
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-white/80" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-200">GPIO 25</div>
                      <div className={`text-[10px] font-semibold ${isSafe ? "text-emerald-400" : "text-slate-500"}`}>
                        SAFE (ON)
                      </div>
                    </div>
                  </div>

                  {/* Amber LED (GPIO 26) */}
                  <div className="flex flex-col items-center space-y-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isWarning
                          ? "bg-amber-400 shadow-[0_0_28px_#f59e0b] border-2 border-amber-100 scale-105"
                          : "bg-amber-950/40 border border-amber-900/50 opacity-25"
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-white/80" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-200">GPIO 26</div>
                      <div className={`text-[10px] font-semibold ${isWarning ? "text-amber-400" : "text-slate-500"}`}>
                        WARNING
                      </div>
                    </div>
                  </div>

                  {/* Red LED (GPIO 27) */}
                  <div className="flex flex-col items-center space-y-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isCritical
                          ? "bg-red-600 shadow-[0_0_32px_#ef4444] border-2 border-red-200 scale-105 animate-pulse"
                          : "bg-red-950/40 border border-red-900/50 opacity-25"
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-white/80" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-200">GPIO 27</div>
                      <div className={`text-[10px] font-semibold ${isCritical ? "text-red-400" : "text-slate-500"}`}>
                        DANGER
                      </div>
                    </div>
                  </div>
                </div>

                {/* Acoustic Buzzer Notification */}
                <div className={`mt-2 p-2.5 rounded-lg border flex items-center justify-between transition-colors ${
                  isCritical
                    ? "bg-red-950/80 border-red-800 text-red-300 animate-pulse"
                    : "bg-slate-900/60 border-slate-800 text-slate-500"
                }`}>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    {isCritical ? <Volume2 className="w-4 h-4 text-red-400 animate-bounce" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                    <span>Buzzer GPIO 14: <strong>{isCritical ? "ACTIVE (ALARM BEEPS)" : "SILENT (NORMAL)"}</strong></span>
                  </div>
                  <span className="text-[10px] font-mono uppercase">{isCritical ? "HAZARD SOUND" : "MUTED"}</span>
                </div>
              </div>

              {/* Simulated 0.96" OLED SSD1306 Display */}
              <div className="p-3.5 rounded-xl bg-black border-2 border-cyan-800/80 font-mono text-[11px] text-cyan-400 space-y-1 shadow-inner">
                <div className="text-[9px] text-cyan-600 uppercase tracking-wider border-b border-cyan-900/60 pb-1 flex justify-between">
                  <span>SSD1306 128x64 OLED (I2C 0x3C)</span>
                  <span>100kHz</span>
                </div>
                <div className="pt-1 font-bold">=== APNA AAHAR IOT NODE ===</div>
                <div>CORE TEMP : {simTemp.toFixed(1)}°C [{tempStatus === "SAFE CONDITION" ? "SAFE" : tempStatus === "WARNING" ? "WARN" : "CRIT"}]</div>
                <div>MASS LOAD : {simWeight.toFixed(1)} kg (~{Math.round(simWeight * 2.2)} meals)</div>
                <div>BIOGAS MQ : {simGasPpm} ppm [{gasStatus === "SAFE CONDITION" ? "CLEAN" : gasStatus === "WARNING" ? "DECAY" : "SPOIL"}]</div>
                <div className="text-cyan-300 font-semibold">
                  STATUS    : {isCritical ? "CRITICAL ALERT!" : isWarning ? "THERMAL WARNING" : "SAFE HOLDING"}
                </div>
              </div>
            </div>

            {/* Right Col (7 cols): Interactive Sliders & Quick Scenario Presets */}
            <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                  Live Sensor Actuators & Potentiometer Sliders
                </span>
                <span className="text-xs text-slate-400">Drag to observe hardware reactions</span>
              </div>

              {/* 1. Food Core Temp (DS18B20) */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Thermometer className="w-4 h-4 text-blue-400" />
                    <span>DS18B20 Food Core Temperature (GPIO 4)</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded ${
                    tempStatus === "SAFE CONDITION"
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : tempStatus === "WARNING"
                      ? "bg-amber-950 text-amber-400 border border-amber-800"
                      : "bg-red-950 text-red-400 border border-red-800 animate-pulse"
                  }`}>
                    {simTemp.toFixed(1)} °C
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="90"
                  step="0.5"
                  value={simTemp}
                  onChange={(e) => setSimTemp(parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setSimMode("HOT_HOLDING"); setSimTemp(64.5); }}
                      className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                        simMode === "HOT_HOLDING"
                          ? "bg-blue-900/60 border-blue-600 text-blue-200"
                          : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      🔥 Hot Mode (≥60°C Safe)
                    </button>
                    <button
                      onClick={() => { setSimMode("COLD_STORAGE"); setSimTemp(3.5); }}
                      className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                        simMode === "COLD_STORAGE"
                          ? "bg-cyan-900/60 border-cyan-600 text-cyan-200"
                          : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      ❄️ Cold Mode (≤4°C Safe)
                    </button>
                  </div>

                  {/* Preset triggers */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSimTemp(simMode === "HOT_HOLDING" ? 65.0 : 3.0)}
                      className="px-2 py-0.5 rounded text-[10px] bg-emerald-900/50 hover:bg-emerald-900 text-emerald-300 border border-emerald-700 cursor-pointer"
                    >
                      Safe Preset
                    </button>
                    <button
                      onClick={() => setSimTemp(simMode === "HOT_HOLDING" ? 53.0 : 6.5)}
                      className="px-2 py-0.5 rounded text-[10px] bg-amber-900/50 hover:bg-amber-900 text-amber-300 border border-amber-700 cursor-pointer"
                    >
                      Drift Warning
                    </button>
                    <button
                      onClick={() => setSimTemp(simMode === "HOT_HOLDING" ? 36.0 : 12.0)}
                      className="px-2 py-0.5 rounded text-[10px] bg-red-900/50 hover:bg-red-900 text-red-300 border border-red-700 cursor-pointer"
                    >
                      Critical Spoilage
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Platform Scale Mass (HX711) */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    <span>HX711 24-Bit ADC Load Cell Scale (DT: GPIO 16, SCK: GPIO 4)</span>
                  </label>
                  <span className="text-sm font-mono font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                    {simWeight.toFixed(1)} kg (~{Math.round(simWeight * 2.2)} meals)
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="120"
                  step="1"
                  value={simWeight}
                  onChange={(e) => setSimWeight(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Empty Scale: 0 kg</span>
                  <span>Average Banquet Batch: 45 kg</span>
                  <span>Full Capacity: 120 kg</span>
                </div>
              </div>

              {/* 3. MQ-4 Biogas & Spoilage Gas PPM */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-purple-400" />
                    <span>MQ-4 / MQ-135 Methane & Spoilage Gas (GPIO 34 ADC1)</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded ${
                    gasStatus === "SAFE CONDITION"
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : gasStatus === "WARNING"
                      ? "bg-amber-950 text-amber-400 border border-amber-800"
                      : "bg-red-950 text-red-400 border border-red-800 animate-pulse"
                  }`}>
                    {simGasPpm} ppm
                  </span>
                </div>

                <input
                  type="range"
                  min="100"
                  max="1200"
                  step="10"
                  value={simGasPpm}
                  onChange={(e) => setSimGasPpm(parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                  <button
                    onClick={() => setSimGasPpm(180)}
                    className="hover:text-emerald-400 cursor-pointer"
                  >
                    • Clean Air (&lt;400 ppm)
                  </button>
                  <button
                    onClick={() => setSimGasPpm(550)}
                    className="hover:text-amber-400 cursor-pointer"
                  >
                    • Fermentation (400-800 ppm)
                  </button>
                  <button
                    onClick={() => setSimGasPpm(950)}
                    className="hover:text-red-400 cursor-pointer"
                  >
                    • Putrefaction Hazard (&gt;800 ppm)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sensor Nodes Table with Strict "No sensor data" vs "Safe condition" Distinction */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {hi ? `कनेक्टेड हार्डवेयर सेंसर नोड्स (${sensors.length})` : `Connected Hardware Sensor Nodes (${sensors.length})`}
            </h2>
            <p className="text-xs text-slate-500">
              {hi
                ? "भौतिक पिन मैपिंग, सिग्नल स्ट्रेंथ और लाइव सुरक्षा वर्गीकरण।"
                : "Physical pin mappings, transmission signal strength, and explicit safety classification"}
            </p>
          </div>
          <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-800">
            4 Online · 1 Offline
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                <th className="py-2.5 px-3">Node ID & Station</th>
                <th className="py-2.5 px-3">Hardware & Sensor</th>
                <th className="py-2.5 px-3">Pin Mapping</th>
                <th className="py-2.5 px-3 text-right">Live Reading</th>
                <th className="py-2.5 px-3 text-right">Signal (RSSI)</th>
                <th className="py-2.5 px-3 text-right">Packets</th>
                <th className="py-2.5 px-3 text-center">Connection</th>
                <th className="py-2.5 px-3 text-center">Safety Evaluation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sensors.map((node) => (
                <tr key={node.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{node.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{node.id} · Heartbeat: {node.lastHeartbeat}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800">{node.sensorType}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{node.hardware}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-600">{node.pinMapping}</td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 text-sm">
                    {node.currentValue} {node.operationalStatus !== "NO SENSOR DATA" && !node.currentValue.includes("°C") && !node.currentValue.includes("%") && !node.currentValue.includes("ppm") ? node.unit : ""}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700">
                    {node.rssi !== 0 ? `${node.rssi} dBm` : "—"}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700">
                    {node.packetsReceived.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {node.connectionState === "ONLINE" ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        ONLINE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300">
                        OFFLINE
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {node.operationalStatus === "SAFE CONDITION" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        SAFE CONDITION
                      </span>
                    )}
                    {node.operationalStatus === "WARNING" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        <AlertTriangle className="w-3 h-3" />
                        WARNING
                      </span>
                    )}
                    {node.operationalStatus === "CRITICAL" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                        <AlertOctagon className="w-3 h-3" />
                        CRITICAL
                      </span>
                    )}
                    {node.operationalStatus === "NO SENSOR DATA" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                        <Info className="w-3 h-3" />
                        NO SENSOR DATA
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* EXPLICIT WOKWI HARDWARE COMPONENT DIRECTORY                                */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Cpu className="w-4 h-4 text-blue-900" />
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              {hi
                ? "Wokwi हार्डवेयर एवं सेंसर विनिर्देश निर्देशिका (Explicit Hardware & Pinout)"
                : "Explicit Wokwi Hardware Components & ESP32 Pinout Specifications"}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Exact component identifiers and physical wiring connections matching Wokwi.com ESP32 electronic simulator.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Component 1: ESP32 */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Microcontroller</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">MCU</span>
            </div>
            <div className="text-[11px] font-bold text-blue-700">wokwi-esp32-devkit-v1</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• ESP32-WROOM-32 (38 Pin)</div>
              <div>• Wi-Fi 802.11 b/g/n + BLE</div>
              <div>• Clock: 240 MHz Dual-Core</div>
              <div>• Operating Voltage: 3.3V</div>
            </div>
          </div>

          {/* Component 2: DS18B20 */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Food Probe</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-100 text-cyan-800">1-Wire</span>
            </div>
            <div className="text-[11px] font-bold text-cyan-700">wokwi-ds18b20</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• Waterproof Stainless Steel</div>
              <div>• VCC → 3.3V / 5.0V</div>
              <div>• GND → GND</div>
              <div>• DATA → GPIO 4 (4.7kΩ pullup)</div>
            </div>
          </div>

          {/* Component 3: HX711 Load Cell */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Weight Scale</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">24-Bit ADC</span>
            </div>
            <div className="text-[11px] font-bold text-emerald-700">wokwi-hx711 + wokwi-loadcell</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• 4x 50kg Strain Gauges (Wheatstone)</div>
              <div>• VCC → 5.0V, GND → GND</div>
              <div>• DT (Data) → GPIO 16</div>
              <div>• SCK (Clock) → GPIO 4</div>
            </div>
          </div>

          {/* Component 4: MQ-4 Gas Sensor */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Biogas Sensor</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">Analog ADC</span>
            </div>
            <div className="text-[11px] font-bold text-purple-700">wokwi-gas-sensor (MQ-4)</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• Detects Methane & Ammonia</div>
              <div>• VCC → 5.0V, GND → GND</div>
              <div>• AOUT → GPIO 34 (ADC1_CH6)</div>
              <div>• Spoilage Threshold: &gt;800 ppm</div>
            </div>
          </div>

          {/* Component 5: DHT22 */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Ambient Climate</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">Digital</span>
            </div>
            <div className="text-[11px] font-bold text-amber-700">wokwi-dht22 (AM2302)</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• Storeroom Ambient Temp & %RH</div>
              <div>• VCC → 3.3V, GND → GND</div>
              <div>• SDA → GPIO 15</div>
              <div>• Humidity Range: 0-100% RH</div>
            </div>
          </div>

          {/* Component 6: Triple Status LEDs */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Visual Status LEDs</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800">3x 5mm</span>
            </div>
            <div className="text-[11px] font-bold text-slate-800">wokwi-led (Green/Yellow/Red)</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• 🟢 Green → GPIO 25 (220Ω)</div>
              <div>• 🟡 Yellow → GPIO 26 (220Ω)</div>
              <div>• 🔴 Red → GPIO 27 (220Ω)</div>
              <div>• Cathodes to GND</div>
            </div>
          </div>

          {/* Component 7: Piezo Buzzer */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Audio Alarm</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">PWM / DIO</span>
            </div>
            <div className="text-[11px] font-bold text-rose-700">wokwi-buzzer</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• Active Piezoelectric Buzzer</div>
              <div>• Pin 1 → GND</div>
              <div>• Pin 2 → GPIO 14 (Active Alarm)</div>
              <div>• Triggers on Spoilage/Decay</div>
            </div>
          </div>

          {/* Component 8: SSD1306 OLED Display */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 font-sans text-xs">Local Screen</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">I2C OLED</span>
            </div>
            <div className="text-[11px] font-bold text-indigo-700">wokwi-ssd1306 (128x64)</div>
            <div className="text-slate-600 text-[11px] space-y-0.5">
              <div>• 0.96-inch Monochrome Display</div>
              <div>• VCC → 3.3V, GND → GND</div>
              <div>• SDA → GPIO 21</div>
              <div>• SCL → GPIO 22</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
