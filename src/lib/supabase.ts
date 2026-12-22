import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { Recipe } from '../types/recipe';

const DEFAULT_SUPABASE_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';

function getEnvValue(key: string): string | undefined {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return (import.meta.env as Record<string, string | undefined>)[key];
  }
  return undefined;
}

const supabaseUrl = getEnvValue('VITE_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
const supabaseAnonKey = getEnvValue('VITE_SUPABASE_ANON_KEY') || DEFAULT_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

export function isSupabaseConfigured(): boolean {
  return !!supabase;
}

export async function getSupabaseSession(): Promise<Session | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.warn('Supabase session check failed:', error.message);
      return null;
    }
    return data.session ?? null;
  } catch (err) {
    console.warn('Error checking Supabase session:', err);
    return null;
  }
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  if (!supabase) {
    return { session: null, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { session: null, error: error.message };
  }
  return { session: data.session ?? null, error: null };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export function onSupabaseAuthChange(
  callback: (session: Session | null) => void
): () => void {
  if (!supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session ?? null);
  });
  return () => subscription.unsubscribe();
}

// Convert database row to app Recipe type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRowToRecipe(row: Record<string, any>): Recipe {
  return {
    id: String(row.id),
    title: String(row.title || 'Untitled Recipe'),
    summary: row.summary || '',
    source: row.source || '',
    sourceUrl: row.source_url || undefined,
    prepTimeMinutes: row.prep_time_minutes || 0,
    cookTimeMinutes: row.cook_time_minutes || 0,
    servings: row.servings || 2,
    tags: Array.isArray(row.tags) ? row.tags : [],
    imageUrl: row.image_url || undefined,
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    instructions: Array.isArray(row.instructions) ? row.instructions : [],
    notes: row.notes || '',
    createdAt: row.created_at || new Date().toISOString(),
    favorite: !!row.favorite,
  };
}

// Convert app Recipe type to database row — NEVER persist base64 data: URLs
function mapRecipeToRow(recipe: Recipe) {
  const safeImageUrl = toCanonicalMiseUrl(recipe.imageUrl);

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
    image_url: safeImageUrl,
    ingredients: recipe.ingredients || [],
    instructions: recipe.instructions || [],
    notes: recipe.notes || null,
    favorite: !!recipe.favorite,
    created_at: recipe.createdAt,
    updated_at: new Date().toISOString(),
  };
}

const MISE_PUB_RE = /^https:\/\/[^/]+\/storage\/v1\/object\/public\/(mise-images)\/([^?#]+)/i;
const MISE_SIGN_RE = /^https:\/\/[^/]+\/storage\/v1\/object\/sign\/(mise-images)\/([^?#]+)/i;

export function toCanonicalMiseUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  const m = trimmed.match(MISE_SIGN_RE);
  if (m) {
    const origin = new URL(trimmed).origin;
    return `${origin}/storage/v1/object/public/${m[1]}/${m[2]}`;
  }
  return trimmed;
}

export async function signMiseImageUrls(urls: (string | null | undefined)[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!supabase) return out;
  const toSign: { raw: string; path: string }[] = [];
  for (const raw of urls) {
    if (!raw || out.has(raw)) continue;
    const m = raw.match(MISE_PUB_RE);
    if (m) {
      toSign.push({ raw, path: decodeURIComponent(m[2]) });
    } else {
      out.set(raw, raw);
    }
  }
  if (toSign.length === 0) return out;
  const uniquePaths = Array.from(new Set(toSign.map((x) => x.path)));
  for (let i = 0; i < uniquePaths.length; i += 100) {
    const { data } = await supabase.storage
      .from('mise-images')
      .createSignedUrls(uniquePaths.slice(i, i + 100), 3600);
    if (!Array.isArray(data)) continue;
    const byPath = new Map<string, string>();
    data.forEach((r) => {
      if (r.path && r.signedUrl) byPath.set(r.path, r.signedUrl);
    });
    toSign.forEach((x) => {
      const s = byPath.get(x.path);
      if (s) out.set(x.raw, s);
    });
  }
  return out;
}

export async function fetchSupabaseRecipes(): Promise<Recipe[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('mise_recipes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase fetch failed:', error.message);
      return null;
    }
    const recipes = (data || []).map(mapRowToRecipe);
    const signed = await signMiseImageUrls(recipes.map((r) => r.imageUrl));
    return recipes.map((r) => ({
      ...r,
      imageUrl: r.imageUrl ? signed.get(r.imageUrl) || r.imageUrl : r.imageUrl,
    }));
  } catch (err) {
    console.warn('Error communicating with Supabase:', err);
    return null;
  }
}

export async function upsertSupabaseRecipe(recipe: Recipe): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) {
    console.warn('Supabase upsert blocked: active auth session required.');
    return false;
  }
  try {
    const row = mapRecipeToRow(recipe);
    const { error } = await supabase.from('mise_recipes').upsert(row);
    if (error) {
      console.warn('Supabase upsert failed:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Error upserting to Supabase:', err);
    return false;
  }
}

export async function deleteSupabaseRecipe(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) {
    console.warn('Supabase delete blocked: active auth session required.');
    return false;
  }
  try {
    const { error } = await supabase.from('mise_recipes').delete().eq('id', id);
    if (error) {
      console.warn('Supabase delete failed:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Error deleting from Supabase:', err);
    return false;
  }
}

/**
 * Resize and compress an image File in the browser to JPEG via Canvas
 * before uploading to Supabase Storage `mise-images` (`recipes/<filename>.jpg`).
 */
export async function compressRecipeImage(
  file: File,
  maxDimension = 1400,
  quality = 0.82
): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'recipe';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadRecipeImage(
  file: File,
  folder = 'recipes'
): Promise<{ url: string | null; error?: string }> {
  if (!supabase) {
    return { url: null, error: 'Supabase is not configured.' };
  }
  const session = await getSupabaseSession();
  if (!session?.user) {
    return {
      url: null,
      error: 'Sign in in Settings to upload photos (or paste an image URL).',
    };
  }
  try {
    const compressed = await compressRecipeImage(file);
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.jpg`;
    const filePath = `${folder}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('mise-images')
      .upload(filePath, compressed, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.warn('Storage upload failed:', uploadError.message);
      return { url: null, error: uploadError.message };
    }

    const { data: signedData } = await supabase.storage
      .from('mise-images')
      .createSignedUrl(filePath, 3600);
    const { data } = supabase.storage.from('mise-images').getPublicUrl(filePath);
    return { url: signedData?.signedUrl || data.publicUrl };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error uploading image to Supabase';
    console.warn('Error uploading image to Supabase:', err);
    return { url: null, error: msg };
  }
}
