export const dynamic = "force-dynamic";

import { RECIPE_LIBRARY, loadStorage, saveStorage } from "@/lib/server/planner";
import { jsonOk, jsonError } from "@/lib/server/util";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const qParam = url.searchParams.get("q");
  const category = url.searchParams.get("category");

  const storage = loadStorage();
  let recipes: any[] = storage.recipes ?? RECIPE_LIBRARY;
  if (qParam) {
    const qLower = qParam.toLowerCase();
    recipes = recipes.filter(
      (r) =>
        String(r.name || "").toLowerCase().includes(qLower) ||
        String(r.name_hi || "").toLowerCase().includes(qLower)
    );
  }
  if (category) {
    const catLower = category.toLowerCase();
    recipes = recipes.filter(
      (r) => String(r.category || "").toLowerCase() === catLower
    );
  }
  return jsonOk(recipes);
}

export async function POST(req: Request) {
  let recipe: any = {};
  try {
    recipe = await req.json();
  } catch {
    recipe = {};
  }

  const name = String(recipe.name ?? "").trim();
  if (!name) {
    return jsonError(400, { detail: "Recipe name is required" });
  }
  const ingredients = recipe.ingredients || [];
  if (!ingredients.length) {
    return jsonError(400, { detail: "At least one ingredient is required" });
  }

  const storage = loadStorage();
  const recipes: any[] = [...(storage.recipes ?? RECIPE_LIBRARY)];
  const rid =
    recipe.recipe_id ||
    `rec-${recipes.length + 1}-${name.toLowerCase().replace(/ /g, "-").slice(0, 20)}`;
  recipe.recipe_id = rid;
  recipe.yield_servings = Number(recipe.yield_servings || 1.0);

  recipes.push(recipe);
  storage.recipes = recipes;
  saveStorage(storage);
  return jsonOk({ status: "created", recipe });
}
