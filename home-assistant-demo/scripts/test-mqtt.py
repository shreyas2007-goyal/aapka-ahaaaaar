#!/usr/bin/env python3
"""
Test local Mosquitto MQTT broker connection, publish, and subscribe.
"""
import sys
import time

try:
    import paho.mqtt.client as mqtt
except ImportError:
    print("[ERROR] paho-mqtt not installed. Run: pip install paho-mqtt")
    sys.exit(1)

received = False

def on_connect(client, userdata, flags, rc):
    print(f"[TEST] Connected to MQTT broker with result code {rc}")
    client.subscribe("aapka_aahar/test")

def on_message(client, userdata, msg):
    global received
    print(f"[TEST] Received message on {msg.topic}: {msg.payload.decode()}")
    received = True

def main():
    client = mqtt.Client(client_id="AapkaAahar-MQTT-Tester")
    client.on_connect = on_connect
    client.on_message = on_message

    print("[TEST] Connecting to Mosquitto on localhost:1883...")
    try:
        client.connect("localhost", 1883, 10)
    except Exception as e:
        print(f"[FAIL] Could not connect to Mosquitto: {e}")
        return 1

    client.loop_start()
    time.sleep(1)

    print("[TEST] Publishing probe message to aapka_aahar/test...")
    client.publish("aapka_aahar/test", "HELLO_MOSQUITTO_LOCAL")

    for _ in range(10):
        if received:
            break
        time.sleep(0.5)

    client.loop_stop()
    client.disconnect()

    if received:
        print("[SUCCESS] Mosquitto MQTT loopback verified!")
        return 0
    else:
        print("[FAIL] Probe message was not received within timeout.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
