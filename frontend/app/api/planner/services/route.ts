export const dynamic = "force-dynamic";

import { DEFAULT_SERVICES, loadStorage, saveStorage } from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const include_archived = url.searchParams.get("include_archived") === "true";

  const storage = loadStorage();
  let services: any[] = storage.services ?? DEFAULT_SERVICES;
  if (!include_archived) {
    services = services.filter((s) => !s.archived);
  }
  services = [...services].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return jsonOk(services);
}

export async function POST(req: Request) {
  let service: any = {};
  try {
    service = await req.json();
  } catch {
    service = {};
  }

  const name = String(service.name ?? "").trim();
  if (!name) {
    return jsonError(400, { detail: "Service name is required" });
  }

  const storage = loadStorage();
  const services: any[] = [...(storage.services ?? DEFAULT_SERVICES)];

  let sid = service.id;
  if (!sid) {
    sid = `srv-${services.length + 1}-${name.toLowerCase().replace(/ /g, "-")}`;
    service.id = sid;
    service.order = services.length + 1;
    service.active = service.active ?? true;
    service.archived = false;
    services.push(service);
  } else {
    let found = false;
    for (let i = 0; i < services.length; i++) {
      if (services[i].id === sid) {
        services[i] = { ...services[i], ...service };
        found = true;
        break;
      }
    }
    if (!found) {
      services.push(service);
    }
  }

  storage.services = services;
  saveStorage(storage);
  return jsonOk({ status: "success", service });
}
