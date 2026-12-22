import {
  supabase,
  getSupabaseSession,
  signMiseImageUrls,
  toCanonicalMiseUrl,
} from './supabase';
import type {
  CoreStaple,
  PantryItem,
  MealPlanEntry,
  GroceryItem,
  PantryLocation,
  PantryShelf,
  PantrySprite,
  Freshness,
  DayKey,
  MealSlot,
  MealTag,
  GroceryAisle,
} from '../types/kitchen';
import { DEFAULT_CORE_STAPLES } from '../types/kitchen';
import type {
  PalateItem,
  PalateKind,
  LattePour,
  LattePattern,
} from '../types/palateAndLatte';

const LS_PANTRY = 'archival_kitchen_pantry_v1';
const LS_MEAL_PLAN = 'archival_kitchen_meal_plan_v1';
const LS_GROCERY = 'archival_kitchen_grocery_v1';
const LS_PALATE = 'archival_kitchen_palate_v1';
const LS_LATTE = 'archival_kitchen_latte_v1';
const LS_CORE_STAPLES = 'archival_kitchen_core_staples_v2';

// ── Local Storage Helpers ───────────────────────────────────────────────────

export function loadLocalPantry(): PantryItem[] {
  try {
    const raw = localStorage.getItem(LS_PANTRY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalPantry(items: PantryItem[]): void {
  try {
    localStorage.setItem(LS_PANTRY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalMealPlan(): MealPlanEntry[] {
  try {
    const raw = localStorage.getItem(LS_MEAL_PLAN);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalMealPlan(entries: MealPlanEntry[]): void {
  try {
    localStorage.setItem(LS_MEAL_PLAN, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function loadLocalGrocery(): GroceryItem[] {
  try {
    const raw = localStorage.getItem(LS_GROCERY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalGrocery(items: GroceryItem[]): void {
  try {
    localStorage.setItem(LS_GROCERY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

// ── Mappers ─────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPantryRow(row: Record<string, any>): PantryItem {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    location: (row.location || 'fridge') as PantryLocation,
    shelf: (row.shelf || 'produce') as PantryShelf,
    sprite: (row.sprite || 'greens') as PantrySprite,
    quantity: row.quantity || '',
    freshness: (row.freshness || 'fresh') as Freshness,
    notes: row.notes || '',
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toPantryRow(item: PantryItem) {
  return {
    id: item.id,
    name: item.name,
    location: item.location,
    shelf: item.shelf,
    sprite: item.sprite,
    quantity: item.quantity || '',
    freshness: item.freshness,
    notes: item.notes || '',
    created_at: item.createdAt,
    updated_at: new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMealRow(row: Record<string, any>): MealPlanEntry {
  return {
    id: String(row.id),
    weekStart: String(row.week_start || ''),
    dayKey: (row.day_key || 'mon') as DayKey,
    slot: (row.slot || 'dinner') as MealSlot,
    title: row.title || '',
    recipeId: row.recipe_id || null,
    tag: (row.tag || '') as MealTag,
    notes: row.notes || '',
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toMealRow(entry: MealPlanEntry) {
  return {
    id: entry.id,
    week_start: entry.weekStart,
    day_key: entry.dayKey,
    slot: entry.slot,
    title: entry.title,
    recipe_id: entry.recipeId || null,
    tag: entry.tag || '',
    notes: entry.notes || '',
    updated_at: new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapGroceryRow(row: Record<string, any>): GroceryItem {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    quantity: row.quantity || '',
    aisle: (row.aisle || 'produce') as GroceryAisle,
    checked: !!row.checked,
    source: (row.source || 'manual') as GroceryItem['source'],
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toGroceryRow(item: GroceryItem) {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity || '',
    aisle: item.aisle,
    checked: !!item.checked,
    source: item.source || 'manual',
    created_at: item.createdAt,
    updated_at: new Date().toISOString(),
  };
}

// ── Pantry CRUD ─────────────────────────────────────────────────────────────

export async function fetchPantryItems(): Promise<PantryItem[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kitchen_pantry_items')
      .select('id, name, location, shelf, sprite, quantity, freshness, notes, created_at, updated_at')
      .order('created_at', { ascending: true });
    if (error) {
      console.warn('Pantry fetch failed:', error.message);
      return null;
    }
    return (data || []).map(mapPantryRow);
  } catch {
    return null;
  }
}

export async function upsertPantryItem(item: PantryItem): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_pantry_items').upsert(toPantryRow(item));
  if (error) {
    console.warn('Pantry upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function upsertPantryItems(items: PantryItem[]): Promise<boolean> {
  if (!supabase || items.length === 0) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase
    .from('kitchen_pantry_items')
    .upsert(items.map(toPantryRow));
  if (error) {
    console.warn('Pantry bulk upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function deletePantryItem(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_pantry_items').delete().eq('id', id);
  if (error) {
    console.warn('Pantry delete failed:', error.message);
    return false;
  }
  return true;
}

// ── Meal Plan CRUD ──────────────────────────────────────────────────────────

export async function fetchMealPlan(weekStart: string): Promise<MealPlanEntry[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kitchen_meal_plan')
      .select('id, week_start, day_key, slot, title, recipe_id, tag, notes, updated_at')
      .eq('week_start', weekStart);
    if (error) {
      console.warn('Meal plan fetch failed:', error.message);
      return null;
    }
    return (data || []).map(mapMealRow);
  } catch {
    return null;
  }
}

export async function upsertMealPlanEntry(entry: MealPlanEntry): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_meal_plan').upsert(toMealRow(entry));
  if (error) {
    console.warn('Meal plan upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function deleteMealPlanEntry(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_meal_plan').delete().eq('id', id);
  if (error) {
    console.warn('Meal plan delete failed:', error.message);
    return false;
  }
  return true;
}

// ── Grocery List CRUD ───────────────────────────────────────────────────────

export async function fetchGroceryItems(): Promise<GroceryItem[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kitchen_grocery_items')
      .select('id, name, quantity, aisle, checked, source, created_at, updated_at')
      .order('created_at', { ascending: true });
    if (error) {
      console.warn('Grocery fetch failed:', error.message);
      return null;
    }
    return (data || []).map(mapGroceryRow);
  } catch {
    return null;
  }
}

export async function upsertGroceryItem(item: GroceryItem): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_grocery_items').upsert(toGroceryRow(item));
  if (error) {
    console.warn('Grocery upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function upsertGroceryItems(items: GroceryItem[]): Promise<boolean> {
  if (!supabase || items.length === 0) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase
    .from('kitchen_grocery_items')
    .upsert(items.map(toGroceryRow));
  if (error) {
    console.warn('Grocery bulk upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function deleteGroceryItem(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_grocery_items').delete().eq('id', id);
  if (error) {
    console.warn('Grocery delete failed:', error.message);
    return false;
  }
  return true;
}

// ── Palate Lab CRUD ─────────────────────────────────────────────────────────

export function loadLocalPalate(): PalateItem[] {
  try {
    const raw = localStorage.getItem(LS_PALATE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalPalate(items: PalateItem[]): void {
  try {
    localStorage.setItem(LS_PALATE, JSON.stringify(items));
  } catch {
    // ignore
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPalateRow(row: Record<string, any>): PalateItem {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    kind: (row.kind || 'favorite') as PalateKind,
    status: String(row.status || 'active'),
    gatewayIdeas: row.gateway_ideas || '',
    notes: row.notes || '',
    tastingLog: Array.isArray(row.tasting_log) ? row.tasting_log : [],
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toPalateRow(item: PalateItem) {
  return {
    id: item.id,
    name: item.name,
    kind: item.kind,
    status: item.status,
    gateway_ideas: item.gatewayIdeas || '',
    notes: item.notes || '',
    tasting_log: item.tastingLog || [],
    created_at: item.createdAt,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchPalateItems(): Promise<PalateItem[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kitchen_palate_items')
      .select('id, name, kind, status, gateway_ideas, notes, tasting_log, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.warn('Palate fetch failed:', error.message);
      return null;
    }
    return (data || []).map(mapPalateRow);
  } catch {
    return null;
  }
}

export async function upsertPalateItem(item: PalateItem): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_palate_items').upsert(toPalateRow(item));
  if (error) {
    console.warn('Palate upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function deletePalateItem(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_palate_items').delete().eq('id', id);
  if (error) {
    console.warn('Palate delete failed:', error.message);
    return false;
  }
  return true;
}

// ── Latte Art Pour Journal CRUD ─────────────────────────────────────────────

export function loadLocalLattePours(): LattePour[] {
  try {
    const raw = localStorage.getItem(LS_LATTE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalLattePours(pours: LattePour[]): void {
  try {
    localStorage.setItem(LS_LATTE, JSON.stringify(pours));
  } catch {
    // ignore
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapLatteRow(row: Record<string, any>): LattePour {
  return {
    id: String(row.id),
    pattern: (row.pattern || 'heart') as LattePattern,
    milkType: row.milk_type || 'Whole Milk',
    rating: Number(row.rating || 3),
    imageUrl: row.image_url || null,
    notes: row.notes || '',
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toLatteRow(pour: LattePour) {
  const safeUrl = toCanonicalMiseUrl(pour.imageUrl);

  return {
    id: pour.id,
    pattern: pour.pattern,
    milk_type: pour.milkType || 'Whole Milk',
    rating: pour.rating || 3,
    image_url: safeUrl,
    notes: pour.notes || '',
    created_at: pour.createdAt,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchLattePours(): Promise<LattePour[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kitchen_latte_pours')
      .select('id, pattern, milk_type, rating, image_url, notes, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.warn('Latte pours fetch failed:', error.message);
      return null;
    }
    const pours = (data || []).map(mapLatteRow);
    const signed = await signMiseImageUrls(pours.map((p) => p.imageUrl));
    return pours.map((p) => ({
      ...p,
      imageUrl: p.imageUrl ? signed.get(p.imageUrl) || p.imageUrl : p.imageUrl,
    }));
  } catch {
    return null;
  }
}

export async function upsertLattePour(pour: LattePour): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_latte_pours').upsert(toLatteRow(pour));
  if (error) {
    console.warn('Latte pour upsert failed:', error.message);
    return false;
  }
  return true;
}

export async function deleteLattePour(id: string): Promise<boolean> {
  if (!supabase) return false;
  const session = await getSupabaseSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('kitchen_latte_pours').delete().eq('id', id);
  if (error) {
    console.warn('Latte pour delete failed:', error.message);
    return false;
  }
  return true;
}

// ── Feel-Good Core Staples ───────────────────────────────────────────────────

export function loadLocalCoreStaples(): CoreStaple[] {
  try {
    const raw = localStorage.getItem(LS_CORE_STAPLES);
    if (!raw) return DEFAULT_CORE_STAPLES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CORE_STAPLES;
    return parsed as CoreStaple[];
  } catch {
    return DEFAULT_CORE_STAPLES;
  }
}

export function saveLocalCoreStaples(staples: CoreStaple[]): void {
  try {
    localStorage.setItem(LS_CORE_STAPLES, JSON.stringify(staples));
  } catch {
    // ignore
  }
}

export async function fetchCoreStaples(): Promise<CoreStaple[] | null> {
  if (!supabase) return null;
  const session = await getSupabaseSession();
  if (!session?.user) return null;

  const { data, error } = await supabase
    .from('kitchen_core_staples')
    .select('id, name, default_quantity, match_keywords, sort_order')
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) return null;

  return data.map((row) => ({
    id: String(row.id),
    name: String(row.name || ''),
    defaultQuantity: String(row.default_quantity || ''),
    matchKeywords: Array.isArray(row.match_keywords) ? row.match_keywords.map(String) : [],
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

export async function upsertCoreStaple(staple: CoreStaple): Promise<void> {
  if (!supabase) return;
  const session = await getSupabaseSession();
  if (!session?.user) return;
  await supabase.from('kitchen_core_staples').upsert({
    id: staple.id,
    name: staple.name.trim(),
    default_quantity: staple.defaultQuantity.trim(),
    match_keywords: staple.matchKeywords,
    sort_order: staple.sortOrder,
    updated_at: new Date().toISOString(),
  });
}

export async function deleteCoreStaple(id: string): Promise<void> {
  if (!supabase) return;
  const session = await getSupabaseSession();
  if (!session?.user) return;
  await supabase.from('kitchen_core_staples').delete().eq('id', id);
}
