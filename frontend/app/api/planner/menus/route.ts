export const dynamic = "force-dynamic";

import { DEFAULT_MENUS, loadStorage, saveStorage } from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET() {
  const storage = loadStorage();
  return jsonOk(storage.menus ?? DEFAULT_MENUS);
}

export async function POST(req: Request) {
  let menu: any = {};
  try {
    menu = await req.json();
  } catch {
    menu = {};
  }

  const name = String(menu.name ?? "").trim();
  if (!name) {
    return jsonError(400, { detail: "Menu name is required" });
  }

  const storage = loadStorage();
  const menus: any[] = [...(storage.menus ?? DEFAULT_MENUS)];
  const mid =
    menu.id ||
    `menu-${menus.length + 1}-${name.toLowerCase().replace(/ /g, "-").slice(0, 20)}`;
  menu.id = mid;

  let found = false;
  for (let i = 0; i < menus.length; i++) {
    if (menus[i].id === mid) {
      menus[i] = { ...menus[i], ...menu };
      found = true;
      break;
    }
  }
  if (!found) {
    menus.push(menu);
  }

  storage.menus = menus;
  saveStorage(storage);
  return jsonOk({ status: "success", menu });
}
