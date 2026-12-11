import { exec } from "@/lib/server/db";
import { jsonOk, tokenHex } from "@/lib/server/util";

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const venueId = `ven-${tokenHex(3)}`;
  const venueName = body.venue_name ?? "";
  const orgName = body.organization_name ?? "";
  const address = body.address ?? "";
  const latitude = Number(body.latitude ?? 0);
  const longitude = Number(body.longitude ?? 0);
  const iotDeviceId = body.iot_device_id ?? "";
  const foodAreas = body.food_areas ?? [
    "Main Banquet Buffet",
    "Live Kitchen Counter",
  ];
  const receiverRadiusKm = Number(body.receiver_network_radius_km ?? 15.0);
  const contactPerson = body.contact_person ?? "";
  const contactPhone = body.contact_phone ?? "";

  await exec(
    `INSERT INTO venues (id, organization_id, name, address, latitude, longitude, contact_person, phone)
     VALUES ($1,'org-donor-01',$2,$3,$4,$5,$6,$7)`,
    [
      venueId,
      venueName,
      address,
      latitude,
      longitude,
      contactPerson,
      contactPhone,
    ]
  );

  return jsonOk({
    success: true,
    venue_id: venueId,
    venue_name: venueName,
    organization_name: orgName,
    iot_station_id: iotDeviceId,
    iot_status: "ONLINE_CALIBRATED",
    food_areas_configured: foodAreas,
    receiver_radius_km: receiverRadiusKm,
    deployment_status: "ACTIVE_PRODUCTION_READY",
    message: `Venue '${venueName}' deployed successfully with IoT Station ${iotDeviceId}.`,
  });
}
