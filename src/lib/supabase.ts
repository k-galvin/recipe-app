import { createClient } from "@supabase/supabase-js";
import { Recipe } from "@/types/recipe";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export function isSupabaseConfigured(): boolean {
  return !!supabase;
}

// Convert database row to app Recipe type
function mapRowToRecipe(row: any): Recipe {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary || "",
    source: row.source || "",
    sourceUrl: row.source_url || undefined,
    prepTimeMinutes: row.prep_time_minutes || 0,
    cookTimeMinutes: row.cook_time_minutes || 0,
    servings: row.servings || 2,
    tags: Array.isArray(row.tags) ? row.tags : [],
    imageUrl: row.image_url || undefined,
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    instructions: Array.isArray(row.instructions) ? row.instructions : [],
    notes: row.notes || "",
    createdAt: row.created_at || new Date().toISOString(),
    favorite: !!row.favorite,
  };
}

// Convert app Recipe type to database row
function mapRecipeToRow(recipe: Recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    summary: recipe.summary || null,
    source: recipe.source || null,
    source_url: recipe.sourceUrl || null,
    prep_time_minutes: recipe.prepTimeMinutes || 0,
    cook_time_minutes: recipe.cookTimeMinutes || 0,
    servings: recipe.servings || 2,
    tags: recipe.tags || [],
    image_url: recipe.imageUrl || null,
    ingredients: recipe.ingredients || [],
    instructions: recipe.instructions || [],
    notes: recipe.notes || null,
    favorite: !!recipe.favorite,
    created_at: recipe.createdAt,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchSupabaseRecipes(): Promise<Recipe[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("mise_recipes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Supabase fetch failed:", error.message);
      return null;
    }
    return (data || []).map(mapRowToRecipe);
  } catch (err) {
    console.warn("Error communicating with Supabase:", err);
    return null;
  }
}

export async function upsertSupabaseRecipe(recipe: Recipe): Promise<boolean> {
  if (!supabase) return false;
  try {
    const row = mapRecipeToRow(recipe);
    const { error } = await supabase.from("mise_recipes").upsert(row);
    if (error) {
      console.warn("Supabase upsert failed:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Error upserting to Supabase:", err);
    return false;
  }
}

export async function deleteSupabaseRecipe(id: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from("mise_recipes").delete().eq("id", id);
    if (error) {
      console.warn("Supabase delete failed:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Error deleting from Supabase:", err);
    return false;
  }
}

export async function uploadRecipeImage(file: File): Promise<string | null> {
  if (!supabase) return null;
  try {
    const fileExt = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `recipes/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("mise-images")
      .upload(filePath, file, { cacheControl: "3600", upsert: true });

    if (uploadError) {
      console.warn("Storage upload failed:", uploadError.message);
      return null;
    }

    const { data } = supabase.storage.from("mise-images").getPublicUrl(filePath);
    return data.publicUrl;
  } catch (err) {
    console.warn("Error uploading image to Supabase:", err);
    return null;
  }
}
