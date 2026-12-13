#!/usr/bin/env python3
"""
Aapka Aahar — Raspberry Pi IoT Edge Gateway
--------------------------------------------
Architecture:
- Connected to Arduino Uno via USB Serial (/dev/ttyACM0 or /dev/ttyUSB0).
- Reads JSON telemetry lines emitted by the Arduino Uno.
- POSTs live telemetry to Aapka Aahar Backend (/api/iot/temperature).
- Alternatively supports direct 1-Wire sensor reading via Raspberry Pi GPIO 4.

Prerequisites on Raspberry Pi:
  sudo apt-get update && sudo apt-get install -y python3-pip
  pip3 install pyserial requests
"""

import sys
import time
import json
import glob
import logging
import requests

try:
    import serial
except ImportError:
    serial = None

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)

# Configuration
SERVER_HOST = "http://127.0.0.1:8001"  # Replace with production backend IP / domain
INGEST_ENDPOINT = f"{SERVER_HOST}/api/iot/temperature"
DEFAULT_BATCH_ID = "AA-2026-00081"
DEFAULT_DEVICE_ID = "IOT-AA-001"
SERIAL_BAUD = 9600


def find_arduino_serial_port():
    """Auto-detect connected Arduino Uno USB serial port on Linux/Mac/Windows."""
    candidates = []
    # Linux (Raspberry Pi OS)
    candidates.extend(glob.glob("/dev/ttyACM*"))
    candidates.extend(glob.glob("/dev/ttyUSB*"))
    # macOS
    candidates.extend(glob.glob("/dev/tty.usbmodem*"))
    candidates.extend(glob.glob("/dev/tty.usbserial*"))
    # Windows
    candidates.extend([f"COM{i}" for i in range(1, 20)])
    
    for port in candidates:
        try:
            s = serial.Serial(port, SERIAL_BAUD, timeout=1)
            s.close()
            return port
        except Exception:
            continue
    return None


def post_telemetry(payload: dict):
    """POSTs sensor reading to Aapka Aahar telemetry ingestion API."""
    try:
        res = requests.post(INGEST_ENDPOINT, json=payload, timeout=5)
        if res.status_code == 200:
            data = res.json()
            logging.info(f"Telemetry Ingested: {payload.get('temperature_celsius')}°C | Safe: {data.get('is_safe_zone')} | Batch: {payload.get('batch_id')}")
        else:
            logging.warning(f"Server returned status {res.status_code}: {res.text[:100]}")
    except Exception as err:
        logging.error(f"Failed to reach Aapka Aahar server at {INGEST_ENDPOINT}: {err}")


def run_arduino_serial_gateway():
    """Main loop reading JSON from Arduino Uno USB serial bridge."""
    if not serial:
        logging.error("pyserial is not installed. Run: pip3 install pyserial requests")
        return

    logging.info("Scanning for connected Arduino Uno...")
    port = find_arduino_serial_port()
    
    while not port:
        logging.warning("No Arduino Uno detected. Retrying in 5 seconds...")
        time.sleep(5)
        port = find_arduino_serial_port()

    logging.info(f"Connected to Arduino Uno on port: {port} at {SERIAL_BAUD} baud")
    
    try:
        ser = serial.Serial(port, SERIAL_BAUD, timeout=2)
        time.sleep(2)  # Allow Arduino reboot after DTR reset
        
        while True:
            line = ser.readline().decode("utf-8", errors="ignore").strip()
            if not line:
                continue
            
            try:
                raw_data = json.loads(line)
                if "temperature_celsius" in raw_data:
                    payload = {
                        "batch_id": raw_data.get("batch_id", DEFAULT_BATCH_ID),
                        "device_id": raw_data.get("device_id", DEFAULT_DEVICE_ID),
                        "temperature_celsius": float(raw_data["temperature_celsius"]),
                        "is_simulated": False
                    }
                    post_telemetry(payload)
                elif "error" in raw_data:
                    logging.warning(f"Arduino reported error: {raw_data['error']}")
            except json.JSONDecodeError:
                logging.debug(f"Non-JSON raw serial message: {line}")
                
    except KeyboardInterrupt:
        logging.info("Gateway stopped by user.")
    except Exception as e:
        logging.error(f"Serial connection lost: {e}. Reconnecting...")
        time.sleep(3)
        run_arduino_serial_gateway()


if __name__ == "__main__":
    logging.info("Starting Aapka Aahar Raspberry Pi IoT Edge Gateway...")
    run_arduino_serial_gateway()
