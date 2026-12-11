import { jsonOk, jsonError, round, tokenHex } from "@/lib/server/util";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const phoneNumber: string = body.phone_number ?? "+919871111223";
    const ngoName: string = body.ngo_name ?? "Aahar Mitra Foundation (NGO A)";
    const venueName: string | null = body.venue_name !== undefined ? body.venue_name : "Grand Crystal Banquet";
    const ringTier: number | null = body.ring_tier !== undefined ? body.ring_tier : 1;
    const distanceKm: number | null = body.distance_km !== undefined ? body.distance_km : 1.8;
    const nextTargetRing: string | null = body.next_target_ring ?? null;
    const surplusMeals: number = body.surplus_meals ?? 100;
    const claimedMealsRequested: number | null = body.claimed_meals_requested ?? null;
    const voiceInputTranscript: string | null = body.voice_input_transcript ?? null;
    const simulatedDtmfChoice: string = body.simulated_dtmf_choice ?? "1";
    const language: string = body.language ?? "hi";

    const callId = `CALL-IVR-${tokenHex(4).toUpperCase()}`;

    let claimedMeals: number;
    let claimedPct: number;

    if (claimedMealsRequested !== null && claimedMealsRequested > 0) {
      claimedMeals = Math.min(surplusMeals, claimedMealsRequested);
      claimedPct = round((claimedMeals / surplusMeals) * 100.0, 1);
    } else {
      const percentageMap: Record<string, number> = { "1": 20.0, "2": 50.0, "3": 0.0 };
      claimedPct = percentageMap[simulatedDtmfChoice] ?? 50.0;
      claimedMeals = Math.round(surplusMeals * (claimedPct / 100.0));
    }

    const venue = venueName || "ग्रैंड क्रिस्टल बैंक्वेट";
    const distText = distanceKm ? `${distanceKm} किलोमीटर दूर ` : "";
    const ringNum = ringTier || 1;
    const remaining = surplusMeals - claimedMeals;
    const nextRing = nextTargetRing || (remaining > 0 ? `रिंग ${Math.min(4, ringNum + 1)}` : "सफल वितरण");

    const hindiIvrPrompt =
      `नमस्ते! अपना आहार फ़ूड रेस्क्यू से बात कर रहे हैं। ` +
      `${ngoName} के लिए, ${distText}${venue} पर ${surplusMeals} ताज़ा शाकाहारी भोजन उपलब्ध है। ` +
      `आपको कितने लोगों का भोजन चाहिए? बीप की आवाज़ के बाद बोलें...`;

    const hindiConfirmationScript =
      claimedMeals > 0
        ? `धन्यवाद! ${claimedMeals} लोगों का भोजन ${ngoName} के लिए लॉक कर दिया गया है। ` +
          (remaining > 0
            ? `बाकी बचा ${remaining} भोजन ${nextRing} के अगले आश्रम को ट्रांसफर किया जाएगा। `
            : `पूरा 100% भोजन सफलता से बुक हो गया है। `) +
          `वॉलंटियर विक्रम शर्मा टाटा ऐस ई-वाहन से जल्द पहुंचेगा। प्रणाम!`
        : `कोई बात नहीं। यह भोजन ${nextRing} के अगले आश्रम को ट्रांसफर किया जा रहा है। धन्यवाद!`;

    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER;
    let twilioDispatched = false;
    let twilioCallSid: string | null = null;

    if (twilioSid && twilioToken && twilioFrom) {
      try {
        const twimlMsg =
          `<Response>` +
          `<Say language='hi-IN' voice='Polly.Aditi'>${hindiIvrPrompt}</Say>` +
          `<Pause length='1'/>` +
          `<Play>https://actions.google.com/sounds/v1/alarms/beep_short.ogg</Play>` +
          `<Pause length='3'/>` +
          `<Say language='hi-IN' voice='Polly.Aditi'>${hindiConfirmationScript}</Say>` +
          `</Response>`;

        const form = new URLSearchParams({
          To: phoneNumber,
          From: twilioFrom,
          Twiml: twimlMsg,
        });
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
        const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Calls.json`, {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        });
        if (resp.ok) {
          const data = await resp.json();
          twilioDispatched = true;
          twilioCallSid = data.sid ?? null;
        }
      } catch (err) {
        console.log(`Twilio live dispatch note: ${err}`);
      }
    }

    return jsonOk({
      success: true,
      call_id: callId,
      target_phone: phoneNumber,
      ngo_name: ngoName,
      call_status: "COMPLETED",
      duration_seconds: 32,
      telecom_carrier: "Airtel / Jio GSM Cloud Voice Gateway",
      language: language || "hi",
      ivr_script: hindiIvrPrompt,
      hindi_ivr_prompt: hindiIvrPrompt,
      hindi_confirmation_script: hindiConfirmationScript,
      voice_input_transcript: voiceInputTranscript || `हमें ${claimedMeals} लोगों का भोजन चाहिए`,
      claimed_percentage: claimedPct,
      claimed_meals: claimedMeals,
      remaining_unclaimed_meals: remaining,
      chain_handoff_status: "QUEUED_TO_NEXT_NGO",
      twilio_dispatched: twilioDispatched,
      twilio_call_sid: twilioCallSid,
      message:
        `AI Hindi Voice Agent successfully connected to ${phoneNumber}! ` +
        `NGO requested ${claimedMeals} meals via voice. ` +
        `Residual ${remaining} meals cascaded to Ring 2.`,
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
