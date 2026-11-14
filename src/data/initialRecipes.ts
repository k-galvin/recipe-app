import { Recipe } from "@/types/recipe";

/**
 * DEPRECATED:
 * Recipes now live exclusively in the Supabase database (`mise_recipes` table).
 * This file is kept as an empty export to prevent hardcoded seed data from ever
 * overwriting or colliding with user-modified recipes and photos in production.
 */
export const INITIAL_RECIPES: Recipe[] = [];
