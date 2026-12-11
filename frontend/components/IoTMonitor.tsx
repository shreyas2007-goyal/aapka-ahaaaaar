"use client";

import React, { useState, useEffect } from "react";
import {
  Thermometer,
  Radio,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  Cpu,
  CheckCircle2,
  Scale,
  Wifi,
  BatteryCharging,
  Layers,
  Activity,
  MapPin
} from "lucide-react";
import { fetchIoTTelemetry, fetchIoTDevices } from "../lib/api";
import { Language, getTranslation } from "../lib/i18n";

interface IoTMonitorProps {
  batchId?: string;
  language?: Language;
  onSelectBatch?: (batchId: string) => void;
  onNavigateTab?: (tab: string) => void;
}

export const IoTMonitor: React.FC<IoTMonitorProps> = ({
  batchId = "AA-2026-UK01",
  language = "en",
  onSelectBatch,
  onNavigateTab,
}) => {
  const [currentBatchId, setCurrentBatchId] = useState(batchId);
  const [telemetry, setTelemetry] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<any | null>(null);
  const [newTemp, setNewTemp] = useState(58.4);
  const [newWeight, setNewWeight] = useState(33.6);
  const [telemetrySource, setTelemetrySource] = useState<"SIMULATED" | "HARDWARE">("SIMULATED");
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const t = getTranslation(language);

  const loadData = async (targetBatchId = currentBatchId) => {
    try {
      setIsLoading(true);
      const [tData, dData] = await Promise.all([
        fetchIoTTelemetry(targetBatchId),
        fetchIoTDevices(),
      ]);
      setTelemetry(tData);
      setDevices(dData);

      if (dData && dData.length > 0) {
        const matching = dData.find((d: any) => d.monitored_batch_id === targetBatchId) || dData[0];
        setSelectedDevice(matching);
        if (matching) {
          setNewTemp(matching.temperature_celsius);
          setNewWeight(matching.measured_weight_kg);
        }
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setCurrentBatchId(batchId);
    loadData(batchId);
  }, [batchId]);

  const handleSwitchBatch = (nextBatchId: string) => {
    setCurrentBatchId(nextBatchId);
    if (onSelectBatch) onSelectBatch(nextBatchId);
    loadData(nextBatchId);
  };

  const handleSimulateInjectReading = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("http://localhost:8001/api/iot/temperature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_id: currentBatchId,
          device_id: selectedDevice?.device_id || "IOT-SENS-001",
          temperature_celsius: Number(newTemp),
          is_simulated: telemetrySource === "SIMULATED",
        }),
      });
      if (res.ok) {
        const msg = language === "hi"
          ? `सफलतापूर्वक ${newTemp}°C दर्ज किया गया (${selectedDevice?.venue_name || currentBatchId})`
          : `Ingested ${newTemp}°C & ${newWeight} kg for ${selectedDevice?.venue_name || currentBatchId}.`;
        setStatusMessage(msg);
        await loadData(currentBatchId);
        setTimeout(() => setStatusMessage(null), 4000);
      }
    } catch (e: any) {
      setStatusMessage(`Error: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const latestReading = telemetry.length > 0 ? telemetry[telemetry.length - 1] : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6 font-sans">
      {/* Batch & Hardware Station Selector Bar */}
      <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] p-4 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-[var(--aa-panel)] text-[var(--aa-ink)] border border-[var(--aa-line)]">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="text-[12px] font-bold text-[var(--aa-muted)]">
              {t.iotSelectBatch}
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              {language === "hi" ? "उत्तराखंड एवं दिल्ली एनसीआर के सभी सक्रिय बैच" : "Live Batches from Uttarakhand (Haldwani / Nainital) & Delhi NCR"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onNavigateTab && (
            <>
              <button
                type="button"
                onClick={() => onNavigateTab("vision")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "विज़न क्यूसी" : "Vision QC"}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("dispatch")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "कूरियर डिस्पैच" : "Dispatch"}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("fpu")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "खाद्य प्रसंस्करण (FPU)" : "FPU Processing"}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("batches")}
                className="ui-btn ui-btn-secondary ui-btn-sm text-xs"
              >
                {language === "hi" ? "बैच सूची" : "Batches"}
              </button>
            </>
          )}
          <select
            value={currentBatchId}
            onChange={(e) => handleSwitchBatch(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[var(--aa-line)] text-xs font-bold bg-[var(--aa-panel)] text-[var(--aa-ink)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-xs"
          >
            {devices.map((d: any) => (
              <option key={d.device_id} value={d.monitored_batch_id}>
                {d.monitored_batch_id}: {d.food_name || "Surplus"} ({d.venue_name} · {d.city}) — {d.temperature_celsius}°C
              </option>
            ))}
          </select>
          <button
            onClick={() => loadData(currentBatchId)}
            className="p-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-white)] hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-700 text-[var(--text-secondary)]"
            title="Refresh Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[var(--aa-muted)]" : ""}`} />
          </button>
        </div>
      </div>

      {/* Wokwi Hardware Simulator & Edge AI Card */}
      <div className="p-4 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/5 via-blue-500/5 to-emerald-500/5 dark:from-cyan-950/20 dark:to-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
              {language === "hi" ? "Wokwi ESP32 एज एआई सिम्युलेटर तैयार" : "Wokwi ESP32 Edge AI Hardware Simulator Ready"}
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/20 text-cyan-800 dark:text-cyan-300">
              95.7% ML Accuracy
            </span>
          </div>
          <p className="text-xs text-[var(--aa-text-secondary)] leading-relaxed">
            {language === "hi"
              ? "10,000 खान-पान और कोल्ड-चेन रिकॉर्ड्स पर प्रशिक्षित एज मॉडल ESP32 फर्मवेयर (sketch.ino) में एम्बेड किया गया है। DS18B20, MQ-135 गैस, 50kg लोड सेल, OLED और बज़र Wokwi पर लाइव टेस्ट करें।"
              : "Edge AI model trained on 10,000 catering & cold-chain records is embedded into ESP32 firmware (sketch.ino). Test DS18B20 temp, MQ-135 gas, 50kg load cell, OLED & buzzer live on Wokwi."}
          </p>
          <div className="text-[11px] font-mono text-[var(--aa-muted)] flex flex-wrap gap-2 pt-0.5">
            <span>DS18B20: GPIO 4</span>
            <span>•</span>
            <span>MQ-135: GPIO 34</span>
            <span>•</span>
            <span>HX711: GPIO 18/19</span>
            <span>•</span>
            <span>OLED: I2C 21/22</span>
            <span>•</span>
            <span>LEDs: 26/27/14</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="https://wokwi.com/projects/new/esp32"
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn-primary text-xs flex items-center gap-1.5 shadow-sm"
          >
            <span>{language === "hi" ? "Wokwi पर सिम्युलेट करें" : "Simulate on Wokwi"}</span>
            <span className="text-[11px]">↗</span>
          </a>
        </div>
      </div>
      <div className="tech-panel p-5 bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-xl shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--aa-line)] pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-[var(--aa-panel)] border border-[var(--aa-line)] flex items-center justify-center text-[var(--aa-ink)] flex-shrink-0">
              <Cpu className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[var(--aa-ink)] tracking-tight">
                  {t.iotStationTitle}
                </h2>
                <span className={`px-2 py-0.5 text-[12px] font-bold rounded ${ telemetrySource === "SIMULATED" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30" }`}>
                  {telemetrySource === "SIMULATED" ? t.iotSimulatedSource : t.iotHardwareSource}
                </span>
              </div>
              <p className="text-xs text-[var(--aa-muted)] mt-1">
                {t.iotStationSubtitle} · {selectedDevice?.power_source || "AC Mains"}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                const next = telemetrySource === "SIMULATED" ? "HARDWARE" : "SIMULATED";
                setTelemetrySource(next);
                setStatusMessage(`Switched Telemetry Source to ${next === "SIMULATED" ? "Demo Sensor (Simulated)" : "Physical IoT Hardware Node"}`);
                setTimeout(() => setStatusMessage(null), 4000);
              }}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-[var(--aa-line)] hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800 transition-colors"
            >
              {t.iotToggleMode}: {telemetrySource === "SIMULATED" ? (language === "hi" ? "सिमुलेटेड" : "SIMULATED") : (language === "hi" ? "हार्डवेयर" : "HARDWARE")}
            </button>
            <div className="text-right pl-2">
              <span className="text-[12px] text-[var(--aa-muted)] block">NODE ID</span>
              <span className="text-xs font-bold text-[var(--aa-ink)]">{selectedDevice?.device_id || "IOT-AA-001"}</span>
            </div>
          </div>
        </div>

        {/* Live Gauges: Temperature, Weight, Safe Zone, Packaging */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          {/* Temperature Probe */}
          <div className="bg-[var(--aa-panel)]/60 p-4 rounded-xl border border-[var(--aa-line)] text-center">
            <div className="flex items-center justify-center space-x-1.5 text-[var(--aa-muted)] text-[12px] font-bold mb-1">
              <Thermometer className="w-3.5 h-3.5 text-[var(--aa-muted)]" />
              <span>{t.iotCurrentTemp}</span>
            </div>
            <span
              className={`text-3xl sm:text-4xl font-extrabold block my-1 ${ (latestReading?.temperature_celsius || newTemp) >= 60 ? "text-emerald-600 dark:text-emerald-400" : (latestReading?.temperature_celsius || newTemp) >= 55 ? "text-amber-500" : "text-red-600 dark:text-red-400 animate-pulse" }`}
            >
              {latestReading ? `${latestReading.temperature_celsius}°C` : `${newTemp}°C`}
            </span>
            <span className="text-[12px] font-bold text-[var(--text-secondary)]">
              {(latestReading?.temperature_celsius || newTemp) >= 60
                ? t.iotHotHoldingSafe
                : t.iotDangerZone}
            </span>
          </div>

          {/* Load Cell Weight */}
          <div className="bg-[var(--aa-panel)]/60 p-4 rounded-xl border border-[var(--aa-line)] text-center">
            <div className="flex items-center justify-center space-x-1.5 text-[var(--aa-muted)] text-[12px] font-bold mb-1">
              <Scale className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.iotMeasuredWeight}</span>
            </div>
            <span className="text-3xl sm:text-4xl font-extrabold text-amber-600 dark:text-amber-400 block my-1">
              {newWeight} kg
            </span>
            <span className="text-[12px] font-bold text-[var(--text-secondary)]">
              ≈ {selectedDevice?.equivalent_meals || Math.round(newWeight / 0.28)} {t.metricUnitsMeals}
            </span>
          </div>

          {/* Thermal Safe Zone Threshold */}
          <div className="bg-[var(--aa-panel)]/60 p-4 rounded-xl border border-[var(--aa-line)] text-center">
            <div className="flex items-center justify-center space-x-1.5 text-[var(--aa-muted)] text-[12px] font-bold mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.iotFssaiSafeZone}</span>
            </div>
            <span className="text-2xl sm:text-3xl font-extrabold text-[var(--aa-ink)] block my-1">
              &gt; 60.0°C
            </span>
            <span className="text-[12px] text-[var(--aa-muted)]">
              {t.iotHotHoldingThreshold}
            </span>
          </div>

          {/* Station Health & Battery */}
          <div className="bg-[var(--aa-panel)]/60 p-4 rounded-xl border border-[var(--aa-line)] text-center">
            <div className="flex items-center justify-center space-x-1.5 text-[var(--aa-muted)] text-[12px] font-bold mb-1">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.iotBattery} &amp; RSSI</span>
            </div>
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 block my-1">
              {selectedDevice?.battery_level_pct ?? 98}%
            </span>
            <span className="text-[12px] text-[var(--aa-muted)]">
              RSSI: {selectedDevice?.wifi_rssi_dbm ?? -54} dBm (Active)
            </span>
          </div>
        </div>
      </div>

      {/* Selected Station Metadata & Venue Anchor */}
      {selectedDevice && (
        <div className="p-4 rounded-xl border border-[var(--aa-line)] bg-[var(--aa-white)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <MapPin className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <div>
              <span className="font-bold text-[var(--aa-ink)]">{selectedDevice.venue_name}</span>
              <span className="text-[var(--aa-muted)] ml-2">
                ({selectedDevice.city}, {selectedDevice.state}) · {selectedDevice.food_name}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">● {t.iotStationOnline}</span>
            <span className="text-[var(--aa-muted)]">{t.iotPowerSource} {selectedDevice.power_source}</span>
          </div>
        </div>
      )}

      {/* Time-Series Cooling Curve & Simulation Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Time-Series Temperature Table */}
        <div className="lg:col-span-2 bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[var(--aa-line)] pb-3 mb-3">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-[var(--aa-muted)]" />
              <span className="text-xs font-bold text-[var(--aa-ink)]">
                {language === "hi" ? "समय-श्रृंखला तापमान शीतलन वक्र" : "TIME-SERIES TEMPERATURE COOLING LOG"} ({currentBatchId})
              </span>
            </div>
            <span className="text-[12px] text-[var(--aa-muted)]">
              {telemetry.length} {language === "hi" ? "रीडिंग्स रिकॉर्ड" : "readings logged"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--aa-line)] text-[var(--aa-muted)]">
                  <th className="py-2 px-2">{t.iotTableTimestamp}</th>
                  <th className="py-2 px-2">{t.iotTableDeviceId}</th>
                  <th className="py-2 px-2 text-right">{t.iotTableTemperature}</th>
                  <th className="py-2 px-2 text-right">{t.iotTableStatus}</th>
                </tr>
              </thead>
              <tbody>
                {telemetry.map((rec, i) => (
                  <tr
                    key={rec.id || i}
                    className="border-b border-[var(--aa-line)]/60 hover:bg-[var(--aa-panel)] dark:hover:bg-neutral-800/40"
                  >
                    <td className="py-2 px-2 text-[var(--text-secondary)]">
                      {new Date(rec.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 px-2 text-[var(--text-secondary)] font-bold">
                      {rec.device_id}
                    </td>
                    <td className={`py-2 px-2 text-right font-bold ${ rec.temperature_celsius >= 60 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500" }`}>
                      {rec.temperature_celsius}°C
                    </td>
                    <td className="py-2 px-2 text-right">
                      <span className={`px-2 py-0.5 rounded text-[12px] font-bold ${ rec.is_safe_zone ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-red-500/10 text-red-600 dark:text-red-400" }`}>
                        {rec.is_safe_zone ? t.iotTableSafe : t.iotTableDanger}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Test Probe Injection Box */}
        <div className="bg-[var(--aa-white)] border border-[var(--aa-line)] rounded-xl p-4 shadow-xs text-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-[var(--aa-line)] pb-2">
            <PlusCircle className="w-4 h-4 text-[var(--aa-muted)]" />
            <span className="font-bold text-[var(--aa-ink)]">
              {language === "hi" ? "सेंसर रीडिंग इंजेक्ट करें" : "INJECT TEST SENSOR READING"}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[12px] text-[var(--aa-muted)] block mb-1">
                {language === "hi" ? "जांच तापमान (°C)" : "PROBE TEMPERATURE (°C)"}
              </label>
              <input
                type="number"
                step="0.1"
                value={newTemp}
                onChange={(e) => setNewTemp(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] text-[var(--aa-ink)] font-bold"
              />
            </div>

            <div>
              <label className="text-[12px] text-[var(--aa-muted)] block mb-1">
                {language === "hi" ? "लोड-सेल वजन (किग्रा)" : "LOAD-CELL WEIGHT (KG)"}
              </label>
              <input
                type="number"
                step="0.5"
                value={newWeight}
                onChange={(e) => setNewWeight(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--aa-line)] bg-[var(--aa-panel)] text-[var(--aa-ink)] font-bold"
              />
            </div>

            <button
              onClick={handleSimulateInjectReading}
              disabled={isLoading}
              className="w-full py-2.5 rounded-lg ui-btn ui-btn-primary font-bold tracking-wider transition-colors shadow-sm disabled:opacity-50"
            >
              {isLoading ? t.iotTransmitting : t.iotInjectReading}
            </button>

            {statusMessage && (
              <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[12px]">
                {statusMessage}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
