export const dynamic = "force-dynamic";

import { MENU_RECIPES } from "@/lib/server/planner";
import { jsonOk } from "@/lib/server/util";

export async function GET() {
  return jsonOk({
    recipes: Object.entries(MENU_RECIPES).map(([key, val]) => ({
      key,
      name: val.name,
      ingredients: val.ingredients,
    })),
  });
}
