import { jsonError, jsonOk, writeAudit } from "@/lib/server/util";
import {
  createOtpChallenge,
  dispatchSmsOtp,
  normalizeIndianPhone,
} from "@/lib/server/phone_gateway";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const rawPhone = String(body.phone || body.phone_number || "");
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) {
    return jsonError(400, { detail: "Please enter a valid 10-digit mobile number" });
  }

  const { verificationId, otp, expiresAt } = createOtpChallenge(phone);
  const dispatch = await dispatchSmsOtp(phone, otp);

  await writeAudit({
    event_type: "PHONE_OTP_DISPATCHED",
    actor_name: phone,
    entity_type: "AUTH_OTP",
    entity_id: phone,
    new_state: dispatch.provider,
    metadata_json: { delivered_sms: dispatch.delivered },
  });

  return jsonOk({
    success: true,
    phone,
    verification_id: verificationId,
    expires_at: expiresAt,
    provider: dispatch.provider,
    delivered_sms: dispatch.delivered,
    test_otp: dispatch.delivered ? null : otp,
    message: dispatch.detail,
  });
}
