import { jsonOk, jsonError } from "@/lib/server/util";
import { filterNotifiedReceivers } from "@/lib/server/cascade";

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const eventId: string = body.event_id ?? "evt-2026-wedding";
    const elapsedMinutes: number = body.elapsed_minutes ?? 0.0;
    const acceptedInActiveRing: boolean = Boolean(body.accepted_in_active_ring ?? false);

    const receiversData = await filterNotifiedReceivers(elapsedMinutes, eventId);

    if (acceptedInActiveRing) {
      return jsonOk({
        success: true,
        escalation_halted: true,
        lifecycle_state: "PACKING_AND_TRANSFER_IN_PROGRESS",
        accepted_at_ring: receiversData.status.active_tier,
        accepted_ring_label: receiversData.status.ring_label,
        elapsed_minutes: elapsedMinutes,
        message:
          `Surplus accepted by NGO in ${receiversData.status.ring_label}! ` +
          `Escalation halted. Food is packed into thermal cambros and courier is dispatched.`,
        dispatched_receivers: receiversData.notified_receivers ?? [],
        status: receiversData.status,
      });
    }

    return jsonOk({
      success: true,
      escalation_halted: false,
      lifecycle_state: "WAITING_RING_ACCEPTANCE",
      elapsed_minutes: elapsedMinutes,
      receivers_data: receiversData,
      status: receiversData.status,
      message: !receiversData.status.is_expired
        ? `Active Window: ${receiversData.status.ring_label}. ${receiversData.status.countdown_seconds}s remaining before auto-escalating.`
        : "Thermal cooked window expired. Diverted to green biogas pathway.",
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}
