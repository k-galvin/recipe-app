import { Recipe } from "@/types/recipe";
import { INITIAL_RECIPES } from "@/data/initialRecipes";

const STORAGE_KEY = "atelier_recipes_v4";
const SETTINGS_KEY = "atelier_settings_v1";

export interface UserSettings {
  geminiApiKey?: string;
  defaultServings?: number;
}

export function getStoredRecipes(): Recipe[] {
  if (typeof window === "undefined") {
    return INITIAL_RECIPES;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RECIPES));
      return INITIAL_RECIPES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_RECIPES;
  } catch (err) {
    console.error("Failed to load recipes from localStorage:", err);
    return INITIAL_RECIPES;
  }
}

export function saveRecipes(recipes: Recipe[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } catch (err) {
    console.error("Failed to save recipes to localStorage:", err);
  }
}

export function getStoredSettings(): UserSettings {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveSettings(settings: UserSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error("Failed to save settings:", err);
  }
}

export function exportRecipesAsJson(): string {
  const recipes = getStoredRecipes();
  return JSON.stringify(recipes, null, 2);
}

export function importRecipesFromJson(jsonString: string): Recipe[] {
  const parsed = JSON.parse(jsonString);
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid recipe backup format: expected an array of recipes");
  }
  saveRecipes(parsed);
  return parsed;
}
