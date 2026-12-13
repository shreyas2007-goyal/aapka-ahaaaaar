import { one } from "@/lib/server/db";
import { jsonError, jsonOk, writeAudit } from "@/lib/server/util";
import {
  normalizeIndianPhone,
  verifyOtpChallenge,
} from "@/lib/server/phone_gateway";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const verificationId = String(body.verification_id || "");
  const otpCode = String(body.otp_code || body.otp || "");
  const rawPhone = String(body.phone || body.phone_number || "");
  const role = String(body.role || "DONOR").toUpperCase();

  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) {
    return jsonError(400, { detail: "Invalid phone number" });
  }

  const check = verifyOtpChallenge(verificationId, otpCode, phone);
  if (!check.valid) {
    return jsonError(400, { detail: check.reason || "OTP verification failed" });
  }

  // Look up matching role user or return verified mobile session
  const roleUser = await one<any>(
    `SELECT u.*, o.name AS org_name FROM users u
     LEFT JOIN organizations o ON o.id = u.organization_id
     WHERE UPPER(u.role) = $1 LIMIT 1`,
    [role]
  );

  await writeAudit({
    event_type: "PHONE_OTP_VERIFIED",
    actor_name: phone,
    entity_type: "AUTH_OTP",
    entity_id: phone,
    new_state: "VERIFIED",
    metadata_json: { role },
  });

  return jsonOk({
    verified: true,
    uid: roleUser?.id || `otp-${phone.slice(-6)}`,
    name: roleUser?.name
      ? `${roleUser.name} (${phone})`
      : `Verified Mobile (${phone})`,
    email: roleUser?.email || `mobile.${phone.replace(/\D/g, "").slice(-10)}@aapkaaahar.in`,
    phone_number: phone,
    role: roleUser?.role || role,
    organization: roleUser?.org_name || "Verified Mobile Partner",
    auth_provider: "phone_otp",
  });
}
