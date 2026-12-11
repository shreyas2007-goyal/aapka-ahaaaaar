import crypto from "crypto";
import { q, nowUtc } from "./db";

// Shared helpers used by all API route handlers.

export function round(v: number | null | undefined, digits = 2): number {
  const f = Math.pow(10, digits);
  return Math.round((v ?? 0) * f) / f;
}

// Python: secrets.token_hex(...) / secrets.choice-style ids
export function tokenHex(bytes = 8): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randomInt(min: number, max: number): number {
  return Math.floor(randomFloat(min, max + 1));
}

// Haversine distance in km — matches the Python backend's haversine usage.
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export interface AuditEntry {
  event_type: string;
  actor_id?: string | null;
  actor_name?: string | null;
  entity_type: string;
  entity_id: string;
  previous_state?: string | null;
  new_state?: string | null;
  metadata_json?: any;
}

// Mirrors inserting an AuditLog row as the Python routers do.
export async function writeAudit(e: AuditEntry): Promise<void> {
  await q(
    `INSERT INTO audit_logs (event_type, actor_id, actor_name, entity_type, entity_id,
       previous_state, new_state, metadata_json, timestamp)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      e.event_type,
      e.actor_id ?? null,
      e.actor_name ?? "SYSTEM",
      e.entity_type,
      e.entity_id,
      e.previous_state ?? null,
      e.new_state ?? null,
      JSON.stringify(e.metadata_json ?? null),
      nowUtc(),
    ]
  );
}

export function jsonError(status: number, body: Record<string, any>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function jsonOk(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
