import crypto from "crypto";

const OTP_SECRET =
  process.env.OTP_SECRET ||
  process.env.DATABASE_URL ||
  "apna-aahar-stateless-otp-secret-2026";

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (raw.trim().startsWith("+") && digits.length >= 10) return `+${digits}`;
  if (digits.length >= 10) return `+${digits}`;
  return "";
}

export function createOtpChallenge(phone: string): {
  verificationId: string;
  otp: string;
  expiresAt: number;
} {
  const otp = String(crypto.randomInt(100000, 999999));
  const expiresAt = Date.now() + 10 * 60_000; // 10 minutes
  const payload = Buffer.from(
    JSON.stringify({ phone, otp, exp: expiresAt }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", OTP_SECRET)
    .update(payload)
    .digest("base64url");
  return {
    verificationId: `${payload}.${sig}`,
    otp,
    expiresAt,
  };
}

export function verifyOtpChallenge(
  verificationId: string,
  otpCode: string,
  phone: string
): { valid: boolean; reason?: string } {
  const parts = (verificationId || "").split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Invalid or missing verification session" };
  }
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", OTP_SECRET)
    .update(payload)
    .digest("base64url");

  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: false, reason: "Invalid verification signature" };
    }
  } catch {
    return { valid: false, reason: "Verification signature mismatch" };
  }

  let data: { phone: string; otp: string; exp: number };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "Corrupted verification token" };
  }

  if (Date.now() > data.exp) {
    return { valid: false, reason: "OTP expired. Please request a new code." };
  }
  if (normalizeIndianPhone(phone) !== data.phone) {
    return { valid: false, reason: "Phone number does not match OTP request" };
  }
  if (otpCode.trim() !== data.otp) {
    return { valid: false, reason: "Incorrect 6-digit OTP code" };
  }
  return { valid: true };
}

export async function dispatchSmsOtp(
  phoneE164: string,
  otp: string
): Promise<{ delivered: boolean; provider: string; detail: string }> {
  const message = `Apna Aahar verification code: ${otp}. Valid for 10 minutes.`;

  // 1. Twilio SMS API
  const twSid = process.env.TWILIO_ACCOUNT_SID;
  const twToken = process.env.TWILIO_AUTH_TOKEN;
  const twFrom = process.env.TWILIO_PHONE_NUMBER;
  if (twSid && twToken && twFrom) {
    try {
      const auth = Buffer.from(`${twSid}:${twToken}`).toString("base64");
      const form = new URLSearchParams({
        To: phoneE164,
        From: twFrom,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      if (res.ok) {
        return {
          delivered: true,
          provider: "TWILIO_SMS",
          detail: `Live SMS dispatched to ${phoneE164} via Twilio`,
        };
      }
    } catch (e: any) {
      console.warn("Twilio SMS dispatch failed, using trial preview:", e?.message);
    }
  }

  // 2. Fast2SMS (India OTP route)
  const fast2smsKey = process.env.FAST2SMS_API_KEY;
  if (fast2smsKey) {
    try {
      const tenDigit = phoneE164.replace(/^\+91/, "").slice(-10);
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: fast2smsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: otp,
          numbers: tenDigit,
        }),
      });
      if (res.ok) {
        return {
          delivered: true,
          provider: "FAST2SMS",
          detail: `Live SMS dispatched to ${phoneE164} via Fast2SMS`,
        };
      }
    } catch (e: any) {
      console.warn("Fast2SMS dispatch failed, using trial preview:", e?.message);
    }
  }

  // 3. MSG91 (India OTP)
  const msg91Key = process.env.MSG91_AUTH_KEY;
  const msg91Template = process.env.MSG91_TEMPLATE_ID;
  if (msg91Key && msg91Template) {
    try {
      const res = await fetch(
        `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(msg91Template)}&mobile=${encodeURIComponent(phoneE164.replace("+", ""))}&otp=${encodeURIComponent(otp)}`,
        {
          method: "POST",
          headers: { authkey: msg91Key },
        }
      );
      if (res.ok) {
        return {
          delivered: true,
          provider: "MSG91",
          detail: `Live SMS dispatched to ${phoneE164} via MSG91`,
        };
      }
    } catch (e: any) {
      console.warn("MSG91 dispatch failed, using trial preview:", e?.message);
    }
  }

  // 4. Built-in Zero-Config Evaluation Gateway (no external SMS key required)
  return {
    delivered: false,
    provider: "TRIAL_GATEWAY",
    detail: `Verification code generated for ${phoneE164}. Trial OTP: ${otp}`,
  };
}

export async function dispatchTwilioAlert(
  toPhone: string,
  text: string
): Promise<{ sent: boolean; provider: string }> {
  const twSid = process.env.TWILIO_ACCOUNT_SID;
  const twToken = process.env.TWILIO_AUTH_TOKEN;
  const twFrom = process.env.TWILIO_PHONE_NUMBER;
  const normalized = normalizeIndianPhone(toPhone);
  if (!twSid || !twToken || !twFrom || !normalized) {
    return { sent: false, provider: "SIMULATED" };
  }
  try {
    const auth = Buffer.from(`${twSid}:${twToken}`).toString("base64");
    const form = new URLSearchParams({
      To: normalized,
      From: twFrom,
      Body: text,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      }
    );
    return { sent: res.ok, provider: res.ok ? "TWILIO_SMS" : "SIMULATED" };
  } catch {
    return { sent: false, provider: "SIMULATED" };
  }
}

export function getApiCapabilities() {
  return {
    database: Boolean(
      process.env.DATABASE_URL &&
        (process.env.DATABASE_URL.startsWith("postgres://") ||
          process.env.DATABASE_URL.startsWith("postgresql://"))
    )
      ? "SUPABASE_POSTGRES"
      : "EMBEDDED_SQLITE",
    sms_otp_provider: process.env.TWILIO_ACCOUNT_SID
      ? "TWILIO"
      : process.env.FAST2SMS_API_KEY
      ? "FAST2SMS"
      : process.env.MSG91_AUTH_KEY
      ? "MSG91"
      : "TRIAL_GATEWAY",
    whatsapp_cloud_live: Boolean(
      process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ),
    telegram_live: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    ai_llm_provider: process.env.GROQ_API_KEY
      ? "GROQ"
      : process.env.GEMINI_API_KEY
      ? "GEMINI"
      : process.env.OPENAI_API_KEY
      ? "OPENAI"
      : "BUILT_IN_NLP",
    firebase_auth_live: Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  };
}
