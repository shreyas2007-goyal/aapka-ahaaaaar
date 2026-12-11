import { jsonOk } from "@/lib/server/util";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const batchId = body.batch_id ?? "AA-2026-00081";
  const channelName = body.channel_name ?? "@ApnaAaharRescue";

  return jsonOk({
    success: true,
    channel: channelName,
    message_id: `tg-msg-${batchId.slice(-5)}`,
    broadcast_text: `🚨 *URGENT FOOD RESCUE ALERT* 🚨\n\nBatch \`${batchId}\` is ready for rescue.\n• South Delhi Corridor (5km Radius)\n• Tap here to claim: http://localhost:3000`,
    reach_subscribers: 1420,
    status: "BROADCAST_SENT",
  });
}
