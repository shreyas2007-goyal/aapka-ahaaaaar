import { q, one, exec, nowUtc } from "./db";
import { tokenHex, writeAudit } from "./util";

// Port of backend/app/safety/passport.py

export async function generatePassport(batchId: string): Promise<any> {
  const existing = await one(`SELECT * FROM food_passports WHERE batch_id = $1`, [batchId]);
  if (existing) return existing;

  const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [batchId]);
  if (!batch) throw new Error(`Batch ${batchId} not found`);

  const token = `AA-2026-${tokenHex(4).toUpperCase()}`;
  const qrPayload = {
    platform: "Aapka Aahar",
    batch_id: batch.id,
    token,
    food_name: batch.food_name,
    estimated_meals: batch.estimated_meals,
    vegetarian: batch.vegetarian,
    reported_at: batch.reported_at,
    safety_status: batch.safety_status,
    verification_url: `/api/food-passport/${token}`,
  };

  const id = `FP-${batch.id.slice(-5)}`;
  await exec(
    `INSERT INTO food_passports (id, batch_id, token, qr_data, created_at, is_valid, is_consumed)
     VALUES ($1,$2,$3,$4,$5,true,false)`,
    [id, batch.id, token, JSON.stringify(qrPayload), nowUtc()]
  );
  await exec(`UPDATE food_batches SET qr_token = $1 WHERE id = $2`, [token, batch.id]);

  return await one(`SELECT * FROM food_passports WHERE id = $1`, [id]);
}

export interface QRScanRequest {
  token: string;
  scanned_by?: string;
  scan_type?: string;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}

// Python serializes timezone-aware UTC as isoformat(); we emit the equivalent
// "YYYY-MM-DDTHH:MM:SS.sssZ" shape.
function scanTimestamp(): string {
  return new Date().toISOString();
}

async function insertScan(req: QRScanRequest, passport: any, batchId: string, result: string, notes: string | null) {
  await exec(
    `INSERT INTO qr_scans (passport_id, batch_id, scanned_by, scan_type, scanned_at, latitude, longitude, verification_result, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      passport.id,
      batchId,
      req.scanned_by ?? "Volunteer Rahul",
      req.scan_type ?? "PICKUP",
      nowUtc(),
      req.latitude ?? null,
      req.longitude ?? null,
      result,
      notes,
    ]
  );
}

// Port of FoodPassportEngine.verify_and_scan
export async function verifyAndScan(req: QRScanRequest): Promise<any> {
  let passport = await one(`SELECT * FROM food_passports WHERE token = $1`, [req.token]);
  if (!passport) {
    passport = await one(`SELECT * FROM food_passports WHERE batch_id = $1`, [req.token]);
  }

  if (!passport) {
    return {
      success: false,
      batch_id: req.token,
      scan_type: req.scan_type ?? "PICKUP",
      verification_result: "INVALID_TOKEN",
      message: "Error: Food Passport QR token could not be verified in registry.",
      timestamp: scanTimestamp(),
      tamper_status: "UNVERIFIED",
    };
  }

  const batch = await one(`SELECT * FROM food_batches WHERE id = $1`, [passport.batch_id]);
  const scanType = req.scan_type ?? "PICKUP";

  if (passport.is_consumed && (scanType === "PICKUP" || scanType === "DELIVERY")) {
    await insertScan(req, passport, batch.id, "DUPLICATE_DELIVERY", "Blocked: Token already finalized and consumed.");
    return {
      success: false,
      batch_id: batch.id,
      scan_type: scanType,
      verification_result: "DUPLICATE_DELIVERY",
      message: `SECURITY ALERT: QR Token for Batch ${batch.id} was already finalized and delivered. Reuse is prevented.`,
      timestamp: scanTimestamp(),
      tamper_status: "BLOCKED_REUSE",
    };
  }

  let resultMsg: string;
  if (scanType === "PICKUP") {
    await exec(`UPDATE food_passports SET pickup_verified_at = $1 WHERE id = $2`, [nowUtc(), passport.id]);
    await exec(`UPDATE food_batches SET status = 'PICKED_UP', updated_at = $1 WHERE id = $2`, [nowUtc(), batch.id]);
    resultMsg = `Pickup verified by ${req.scanned_by ?? "Volunteer Rahul"}. Batch ${batch.id} marked as PICKED UP.`;
    await writeAudit({
      event_type: "PICKUP_CONFIRMED",
      actor_name: req.scanned_by ?? "Volunteer Rahul",
      entity_type: "FOOD_BATCH",
      entity_id: batch.id,
      previous_state: "DISPATCHED",
      new_state: "PICKED_UP",
    });
  } else if (scanType === "DELIVERY") {
    await exec(
      `UPDATE food_passports SET delivery_verified_at = $1, is_consumed = true, is_valid = false WHERE id = $2`,
      [nowUtc(), passport.id]
    );
    await exec(
      `UPDATE food_batches SET status = 'DELIVERED', actual_meals = estimated_meals, updated_at = $1 WHERE id = $2`,
      [nowUtc(), batch.id]
    );
    resultMsg = `Delivery verified and accepted. Batch ${batch.id} marked as DELIVERED. Custody finalized.`;
    await writeAudit({
      event_type: "DELIVERY_CONFIRMED",
      actor_name: req.scanned_by ?? "Volunteer Rahul",
      entity_type: "FOOD_BATCH",
      entity_id: batch.id,
      previous_state: "IN_TRANSIT",
      new_state: "DELIVERED",
    });
  } else {
    resultMsg = `Audit inspection scan recorded for batch ${batch.id}.`;
  }

  await insertScan(req, passport, batch.id, "VALID", req.notes || resultMsg);

  return {
    success: true,
    batch_id: batch.id,
    scan_type: scanType,
    verification_result: "VALID",
    message: resultMsg,
    timestamp: scanTimestamp(),
    tamper_status: "AUTHENTIC_UNBROKEN",
  };
}
