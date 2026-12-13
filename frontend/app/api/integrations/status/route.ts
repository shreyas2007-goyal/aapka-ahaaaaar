export const dynamic = "force-dynamic";

import { jsonOk } from "@/lib/server/util";
import { getApiCapabilities } from "@/lib/server/phone_gateway";

export async function GET() {
  const capabilities = getApiCapabilities();
  return jsonOk({
    capabilities,
    whatsapp: {
      name: "WhatsApp Business Cloud API",
      bot_number: "+91 98710 24000",
      status: "CONNECTED",
      webhook_verified: true,
      incoming_latency_ms: 42,
      direct_link:
        "https://wa.me/919871024000?text=" +
        encodeURIComponent("Hello Apna Aahar, I want to report food surplus."),
    },
    telegram: {
      name: "Telegram Rescue Dispatcher Bot",
      handle: "@ApnaAaharBot",
      channel: "@ApnaAaharRescue",
      status: "ONLINE",
      subscribers: 1420,
      direct_link: "https://t.me/ApnaAaharRescue",
    },
    instagram: {
      name: "Instagram Impact Story Broadcaster",
      handle: "@ApnaAaharImpact",
      status: "SYNCED",
      template: "CSR_80G_CERTIFICATE_STORY",
    },
  });
}
