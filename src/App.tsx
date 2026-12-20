import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, CalendarDays, Clock, Coffee, Heart, Plus, Refrigerator, Search, Utensils } from 'lucide-react';
import type { Recipe } from './types/recipe';
import {
  getMondayIso,
  inferPantryDefaults,
  type GroceryItem,
  type KitchenTab,
  type MealPlanEntry,
  type PantryItem,
} from './types/kitchen';
import type { LattePour, PalateItem } from './types/palateAndLatte';
import type { FieldGuideSpotSummary, RestaurantDish } from './types/dishLog';
import { getStoredRecipes, saveRecipes } from './lib/storage';
import {
  isSupabaseConfigured,
  fetchSupabaseRecipes,
  upsertSupabaseRecipe,
  deleteSupabaseRecipe,
  getSupabaseSession,
  onSupabaseAuthChange,
} from './lib/supabase';
import {
  loadLocalPantry,
  saveLocalPantry,
  loadLocalMealPlan,
  saveLocalMealPlan,
  loadLocalGrocery,
  saveLocalGrocery,
  fetchPantryItems,
  upsertPantryItem,
  upsertPantryItems,
  deletePantryItem,
  fetchMealPlan,
  upsertMealPlanEntry,
  deleteMealPlanEntry,
  fetchGroceryItems,
  upsertGroceryItem,
  upsertGroceryItems,
  deleteGroceryItem,
  loadLocalPalate,
  saveLocalPalate,
  fetchPalateItems,
  upsertPalateItem,
  deletePalateItem,
  loadLocalLattePours,
  saveLocalLattePours,
  fetchLattePours,
  upsertLattePour,
  deleteLattePour,
  loadLocalDishes,
  saveLocalDishes,
  fetchRestaurantDishes,
  upsertRestaurantDish,
  deleteRestaurantDish,
  fetchFieldGuideFoodSpots,
} from './lib/kitchenDb';
import { Spine } from './components/Spine';
import { TopNav } from './components/TopNav';
import { RecipeCard } from './components/RecipeCard';
import { RecipeModal } from './components/RecipeModal';
import { CookMode } from './components/CookMode';
import { ImportModal } from './components/ImportModal';
import { SuggestionsDrawer } from './components/SuggestionsDrawer';
import { SettingsModal } from './components/SettingsModal';
import { PantryView } from './components/PantryView';
import { MealPlanView } from './components/MealPlanView';
import { PalateLabView } from './components/PalateLabView';
import { LatteArtView } from './components/LatteArtView';
import { DishLogView } from './components/DishLogView';
import './styles/recipes.scss';

const CORE_CATEGORIES = ['All', 'Morning', 'Bread', 'Pastry', 'Sweets', 'Savory'];

export interface RecipesAppProps {
  embedded?: boolean;
}

export const App: React.FC<RecipesAppProps> = ({ embedded = false }) => {
  const [activeTab, setActiveTab] = useState<KitchenTab>('pantry');

  // Core data
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [pantryItems, setPantryItems] = useState<PantryItem[]>([]);
  const [mealEntries, setMealEntries] = useState<MealPlanEntry[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [palateItems, setPalateItems] = useState<PalateItem[]>([]);
  const [lattePours, setLattePours] = useState<LattePour[]>([]);
  const [dishes, setDishes] = useState<RestaurantDish[]>([]);
  const [fieldGuideSpots, setFieldGuideSpots] = useState<FieldGuideSpotSummary[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);

  // Recipe filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [quickOnly, setQuickOnly] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);

  // Active modals & overlays
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null);
  const [cookingState, setCookingState] = useState<{ recipe: Recipe; scale: number } | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  const weekStart = useMemo(() => getMondayIso(weekOffset), [weekOffset]);

  // Initial load from local cache + remote sync
  useEffect(() => {
    const cachedRecipes = getStoredRecipes();
    if (cachedRecipes.length > 0) setRecipes(cachedRecipes);

    const cachedPantry = loadLocalPantry();
    if (cachedPantry.length > 0) setPantryItems(cachedPantry);

    const cachedPlan = loadLocalMealPlan();
    if (cachedPlan.length > 0) setMealEntries(cachedPlan);

    const cachedGrocery = loadLocalGrocery();
    if (cachedGrocery.length > 0) setGroceryItems(cachedGrocery);

    const cachedPalate = loadLocalPalate();
    if (cachedPalate.length > 0) setPalateItems(cachedPalate);

    const cachedLatte = loadLocalLattePours();
    if (cachedLatte.length > 0) setLattePours(cachedLatte);

    const cachedDishes = loadLocalDishes();
    if (cachedDishes.length > 0) setDishes(cachedDishes);

    if (isSupabaseConfigured()) {
      fetchSupabaseRecipes().then((remote) => {
        if (remote !== null) {
          setRecipes(remote);
          saveRecipes(remote);
        }
      });

      fetchPantryItems().then((remote) => {
        if (remote !== null) {
          setPantryItems(remote);
          saveLocalPantry(remote);
        }
      });

      fetchGroceryItems().then((remote) => {
        if (remote !== null) {
          setGroceryItems(remote);
          saveLocalGrocery(remote);
        }
      });

      fetchPalateItems().then((remote) => {
        if (remote !== null) {
          setPalateItems(remote);
          saveLocalPalate(remote);
        }
      });

      fetchLattePours().then((remote) => {
        if (remote !== null) {
          setLattePours(remote);
          saveLocalLattePours(remote);
        }
      });

      fetchRestaurantDishes().then((remote) => {
        if (remote !== null) {
          setDishes(remote);
          saveLocalDishes(remote);
        }
      });

      fetchFieldGuideFoodSpots().then((spots) => {
        setFieldGuideSpots(spots);
      });

      getSupabaseSession().then((s) => setCloudConnected(!!s?.user));
      return onSupabaseAuthChange((s) => setCloudConnected(!!s?.user));
    }
  }, []);

  // Fetch active week's meal plan whenever weekStart changes
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    fetchMealPlan(weekStart).then((remote) => {
      if (remote !== null) {
        setMealEntries((prev) => {
          const otherWeeks = prev.filter((e) => e.weekStart !== weekStart);
          const merged = [...otherWeeks, ...remote];
          saveLocalMealPlan(merged);
          return merged;
        });
      }
    });
  }, [weekStart]);

  // ── Recipe Handlers ────────────────────────────────────────────────────────
  function updateRecipes(newRecipes: Recipe[]) {
    setRecipes(newRecipes);
    saveRecipes(newRecipes);
  }

  function handleSaveRecipe(recipeToSave: Recipe) {
    const exists = recipes.some((r) => r.id === recipeToSave.id);
    const updated = exists
      ? recipes.map((r) => (r.id === recipeToSave.id ? recipeToSave : r))
      : [recipeToSave, ...recipes];

    updateRecipes(updated);
    if (viewingRecipe && viewingRecipe.id === recipeToSave.id) {
      setViewingRecipe(recipeToSave);
    }
    if (isSupabaseConfigured()) {
      upsertSupabaseRecipe(recipeToSave);
    }
  }

  function handleDeleteRecipe(id: string) {
    const updated = recipes.filter((r) => r.id !== id);
    updateRecipes(updated);
    setViewingRecipe(null);
    if (isSupabaseConfigured()) {
      deleteSupabaseRecipe(id);
    }
  }

  function handleToggleFavorite(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    let updatedTarget: Recipe | null = null;
    const updated = recipes.map((r) => {
      if (r.id === id) {
        updatedTarget = { ...r, favorite: !r.favorite };
        return updatedTarget;
      }
      return r;
    });
    updateRecipes(updated);
    if (viewingRecipe && viewingRecipe.id === id) {
      setViewingRecipe({ ...viewingRecipe, favorite: !viewingRecipe.favorite });
    }
    if (updatedTarget && isSupabaseConfigured()) {
      upsertSupabaseRecipe(updatedTarget);
    }
  }

  // ── Pantry Handlers ────────────────────────────────────────────────────────
  function handleSavePantryItem(item: PantryItem) {
    setPantryItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      const next = exists ? prev.map((p) => (p.id === item.id ? item : p)) : [...prev, item];
      saveLocalPantry(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertPantryItem(item);
    }
  }

  function handleBulkAddPantry(items: PantryItem[]) {
    setPantryItems((prev) => {
      const next = [...prev, ...items];
      saveLocalPantry(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertPantryItems(items);
    }
  }

  function handleDeletePantryItem(id: string) {
    setPantryItems((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalPantry(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deletePantryItem(id);
    }
  }

  // ── Meal Plan Handlers ─────────────────────────────────────────────────────
  function handleSaveMealEntry(entry: MealPlanEntry) {
    setMealEntries((prev) => {
      const exists = prev.some((m) => m.id === entry.id);
      const next = exists ? prev.map((m) => (m.id === entry.id ? entry : m)) : [...prev, entry];
      saveLocalMealPlan(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertMealPlanEntry(entry);
    }
  }

  function handleDeleteMealEntry(id: string) {
    setMealEntries((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveLocalMealPlan(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deleteMealPlanEntry(id);
    }
  }

  // ── Grocery Handlers ───────────────────────────────────────────────────────
  function handleSaveGroceryItem(item: GroceryItem) {
    setGroceryItems((prev) => {
      const exists = prev.some((g) => g.id === item.id);
      const next = exists ? prev.map((g) => (g.id === item.id ? item : g)) : [...prev, item];
      saveLocalGrocery(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertGroceryItem(item);
    }
  }

  function handleBulkAddGrocery(items: GroceryItem[]) {
    setGroceryItems((prev) => {
      const next = [...prev, ...items];
      saveLocalGrocery(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertGroceryItems(items);
    }
  }

  function handleDeleteGroceryItem(id: string) {
    setGroceryItems((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveLocalGrocery(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deleteGroceryItem(id);
    }
  }

  // ── Palate Lab Handlers ────────────────────────────────────────────────────
  function handleSavePalateItem(item: PalateItem) {
    setPalateItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      const next = exists ? prev.map((p) => (p.id === item.id ? item : p)) : [item, ...prev];
      saveLocalPalate(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertPalateItem(item);
    }
  }

  function handleDeletePalateItem(id: string) {
    setPalateItems((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalPalate(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deletePalateItem(id);
    }
  }

  // ── Latte Art Handlers ─────────────────────────────────────────────────────
  function handleSaveLattePour(pour: LattePour) {
    setLattePours((prev) => {
      const exists = prev.some((p) => p.id === pour.id);
      const next = exists ? prev.map((p) => (p.id === pour.id ? pour : p)) : [pour, ...prev];
      saveLocalLattePours(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertLattePour(pour);
    }
  }

  function handleDeleteLattePour(id: string) {
    setLattePours((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalLattePours(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deleteLattePour(id);
    }
  }

  // ── Dish Log Handlers ──────────────────────────────────────────────────────
  function handleSaveDish(dish: RestaurantDish) {
    setDishes((prev) => {
      const exists = prev.some((d) => d.id === dish.id);
      const next = exists ? prev.map((d) => (d.id === dish.id ? dish : d)) : [dish, ...prev];
      saveLocalDishes(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertRestaurantDish(dish);
    }
  }

  function handleDeleteDish(id: string) {
    setDishes((prev) => {
      const next = prev.filter((d) => d.id !== id);
      saveLocalDishes(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      deleteRestaurantDish(id);
    }
  }

  function handleRecreateDishAsRecipe(dish: RestaurantDish) {
    const draft: Recipe = {
      id: `rec-${Date.now()}`,
      title: `${dish.spotName}-Style ${dish.dishName}`,
      summary: dish.notes || `Inspired by ${dish.dishName} at ${dish.spotName}.`,
      source: dish.city ? `${dish.spotName} (${dish.city})` : dish.spotName,
      servings: 1,
      tags: dish.course === 'pastry' ? ['Pastry'] : dish.course === 'dessert' ? ['Sweets'] : ['Savory'],
      imageUrl: dish.imageUrl || undefined,
      ingredients: [],
      instructions: [],
      notes: dish.notes || '',
      createdAt: new Date().toISOString(),
    };
    setEditingRecipe(draft);
    setIsImportOpen(true);
  }

  function handleQuickAddGroceryFromPantry(name: string, quantity = '') {
    const existing = groceryItems.find(
      (g) => g.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (existing) return;
    const inferred = inferPantryDefaults(name);
    const now = new Date().toISOString();
    handleSaveGroceryItem({
      id: `groc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      quantity,
      aisle: inferred.aisle,
      checked: false,
      source: 'pantry_low',
      createdAt: now,
      updatedAt: now,
    });
  }

  function handlePutAwayChecked(checkedItems: GroceryItem[]) {
    const now = new Date().toISOString();
    const newPantry: PantryItem[] = [];
    const updatedExistingPantry: PantryItem[] = [];

    checkedItems.forEach((g) => {
      const match = pantryItems.find(
        (p) => p.name.trim().toLowerCase() === g.name.trim().toLowerCase()
      );
      if (match) {
        updatedExistingPantry.push({
          ...match,
          freshness: 'fresh',
          quantity: g.quantity || match.quantity,
          updatedAt: now,
        });
      } else {
        const inferred = inferPantryDefaults(g.name);
        newPantry.push({
          id: `pantry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: g.name,
          location: inferred.location,
          shelf: inferred.shelf,
          sprite: inferred.sprite,
          quantity: g.quantity || '',
          freshness: 'fresh',
          notes: '',
          createdAt: now,
          updatedAt: now,
        });
      }
    });

    const updatedMap = new Map(updatedExistingPantry.map((u) => [u.id, u]));
    setPantryItems((prev) => {
      const next = [...prev.map((p) => updatedMap.get(p.id) || p), ...newPantry];
      saveLocalPantry(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      upsertPantryItems([...updatedExistingPantry, ...newPantry]);
    }

    const checkedIds = new Set(checkedItems.map((c) => c.id));
    setGroceryItems((prev) => {
      const next = prev.filter((g) => !checkedIds.has(g.id));
      saveLocalGrocery(next);
      return next;
    });
    if (isSupabaseConfigured()) {
      checkedItems.forEach((c) => deleteGroceryItem(c.id));
    }
  }

  // ── Derived Recipe Filtering ───────────────────────────────────────────────
  const allCategories = useMemo(() => {
    const presentCore = CORE_CATEGORIES.filter((cat) => {
      if (cat === 'All') return true;
      return recipes.some((r) => r.tags.includes(cat));
    });
    const extraTags = new Set<string>();
    recipes.forEach((r) =>
      r.tags.forEach((t) => {
        if (!CORE_CATEGORIES.includes(t)) extraTags.add(t);
      })
    );
    return [...presentCore, ...Array.from(extraTags)];
  }, [recipes]);

  const catalogCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    recipes.forEach((r, idx) => {
      map.set(r.id, `ARC-KIT-${String(idx + 1).padStart(3, '0')}`);
    });
    return map;
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      if (favoritesOnly && !recipe.favorite) return false;
      if (quickOnly) {
        const total = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
        const isQuickTag = recipe.tags.some((t) => t.toLowerCase() === 'quick');
        if (!isQuickTag && (total === 0 || total > 30)) return false;
      }
      if (selectedTag !== 'All' && !recipe.tags.includes(selectedTag)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = recipe.title.toLowerCase().includes(q);
        const matchesSummary = recipe.summary?.toLowerCase().includes(q);
        const matchesIngredient = recipe.ingredients.some(
          (i) => i.name.toLowerCase().includes(q) || i.originalText?.toLowerCase().includes(q)
        );
        const matchesTag = recipe.tags.some((t) => t.toLowerCase().includes(q));
        return matchesTitle || matchesSummary || matchesIngredient || matchesTag;
      }
      return true;
    });
  }, [recipes, selectedTag, favoritesOnly, quickOnly, searchQuery]);

  const groceryLeftCount = useMemo(
    () => groceryItems.filter((g) => !g.checked).length,
    [groceryItems]
  );

  const spineLabel =
    activeTab === 'pantry'
      ? 'LARDER'
      : activeTab === 'planner'
      ? 'MEAL PLAN'
      : activeTab === 'palate'
      ? 'PALATE LAB'
      : activeTab === 'latte'
      ? 'LATTE ART'
      : activeTab === 'dishes'
      ? 'DISH LOG'
      : favoritesOnly
      ? 'FAVORITES'
      : quickOnly
      ? 'QUICK'
      : selectedTag.toUpperCase();

  const mastheadMeta: Record<KitchenTab, { overline: string; title: string; subtitle: string }> = {
    pantry: {
      overline: 'ARCHIVAL // KITCHEN — LARDER',
      title: 'Fridge & Cupboard',
      subtitle: 'a cozy visual snapshot of what’s stocked, what’s fresh & what to cook next',
    },
    planner: {
      overline: 'ARCHIVAL // KITCHEN — WEEKLY PAD',
      title: 'Meal Plan & Market List',
      subtitle: 'relaxed solo planning, leftovers & a grocery pad synced to your shelves',
    },
    palate: {
      overline: 'ARCHIVAL // KITCHEN — PALATE LAB',
      title: 'Obsessions & Taste Notes',
      subtitle: 'current food fixations, favorite ingredients & things you’re learning to love',
    },
    latte: {
      overline: 'ARCHIVAL // KITCHEN — LATTE STUDIO',
      title: 'Latte Art Studio',
      subtitle: 'pour guides, microfoam troubleshooting & your cup-by-cup progress journal',
    },
    dishes: {
      overline: 'ARCHIVAL // KITCHEN — FIELD GUIDE DINING',
      title: 'Restaurant Dish Log',
      subtitle: 'favorite orders, pastries & drinks across your Field Guide spots',
    },
    recipes: {
      overline: 'ARCHIVAL // KITCHEN — COOKBOOK',
      title: 'Culinary Index',
      subtitle: 'a quiet repository of dishes, seasonal methods & kitchen notes',
    },
  };

  const currentMasthead = mastheadMeta[activeTab];

  return (
    <div className={`recipes-app ${embedded ? 'is-embedded' : ''}`}>
      {!embedded && <Spine currentViewLabel={spineLabel} />}

      <div className="rec-shell">
        <TopNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          recipeCount={recipes.length}
          pantryCount={pantryItems.length}
          groceryLeftCount={groceryLeftCount}
          palateCount={palateItems.length}
          latteCount={lattePours.length}
          dishCount={dishes.length}
          cloudConnected={cloudConnected}
          onOpenImport={() => {
            setEditingRecipe(null);
            setIsImportOpen(true);
          }}
          onOpenSuggestions={() => setIsSuggestionsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="rec-main">
          {/* Editorial Masthead */}
          <section className={`rec-masthead ${activeTab === 'pantry' ? 'kit-masthead-compact' : ''}`}>
            <div className="rec-masthead-top">
              <div>
                <span className="rec-overline rec-accent">{currentMasthead.overline}</span>
                <h1 className="rec-title">{currentMasthead.title}</h1>
              </div>
              {activeTab !== 'pantry' && (
                <p className="rec-subtitle">{currentMasthead.subtitle}</p>
              )}
            </div>

            {/* Mobile Tab Switcher */}
            <nav className="kit-mobile-tabs" aria-label="Kitchen sections">
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'pantry' ? 'active' : ''}`}
                onClick={() => setActiveTab('pantry')}
              >
                <Refrigerator size={13} />
                <span>Larder</span>
              </button>
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'planner' ? 'active' : ''}`}
                onClick={() => setActiveTab('planner')}
              >
                <CalendarDays size={13} />
                <span>Plan</span>
              </button>
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'palate' ? 'active' : ''}`}
                onClick={() => setActiveTab('palate')}
              >
                <Heart size={13} />
                <span>Palate</span>
              </button>
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'latte' ? 'active' : ''}`}
                onClick={() => setActiveTab('latte')}
              >
                <Coffee size={13} />
                <span>Latte</span>
              </button>
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'dishes' ? 'active' : ''}`}
                onClick={() => setActiveTab('dishes')}
              >
                <Utensils size={13} />
                <span>Dishes</span>
              </button>
              <button
                type="button"
                className={`kit-mobile-tab ${activeTab === 'recipes' ? 'active' : ''}`}
                onClick={() => setActiveTab('recipes')}
              >
                <BookOpen size={13} />
                <span>Recipes</span>
              </button>
            </nav>

            {/* Recipe-specific search & filter bar */}
            {activeTab === 'recipes' && (
              <>
                <div className="rec-mobile-search">
                  <Search size={14} className="rec-search-icon" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dishes, ingredients, tags..."
                    aria-label="Search recipes"
                  />
                </div>

                <div className="rec-filter-bar">
                  <nav aria-label="Recipe categories" className="rec-pills">
                    {allCategories.map((cat) => {
                      const count =
                        cat === 'All'
                          ? recipes.length
                          : recipes.filter((r) => r.tags.includes(cat)).length;

                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedTag(cat)}
                          className={`rec-pill ${selectedTag === cat ? 'active' : ''}`}
                        >
                          <span>{cat}</span>
                          <span className="rec-pill-count">{count}</span>
                        </button>
                      );
                    })}
                  </nav>

                  <div className="rec-quick-toggles">
                    <button
                      type="button"
                      onClick={() => setFavoritesOnly((prev) => !prev)}
                      className={`rec-pill ${favoritesOnly ? 'active' : ''}`}
                      aria-pressed={favoritesOnly}
                    >
                      <Heart size={10} fill={favoritesOnly ? 'currentColor' : 'none'} />
                      <span>Favorites</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickOnly((prev) => !prev)}
                      className={`rec-pill ${quickOnly ? 'active' : ''}`}
                      aria-pressed={quickOnly}
                    >
                      <Clock size={10} />
                      <span>Quick ≤30m</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* TAB 1: Illustrated Fridge & Pantry */}
          {activeTab === 'pantry' && (
            <PantryView
              items={pantryItems}
              recipes={recipes}
              onSaveItem={handleSavePantryItem}
              onBulkAddItems={handleBulkAddPantry}
              onDeleteItem={handleDeletePantryItem}
              onAddToGrocery={handleQuickAddGroceryFromPantry}
              onOpenRecipe={(r) => setViewingRecipe(r)}
            />
          )}

          {/* TAB 2: Meal Planner & Smart Grocery List */}
          {activeTab === 'planner' && (
            <MealPlanView
              weekStart={weekStart}
              weekOffset={weekOffset}
              onChangeWeekOffset={(d) => setWeekOffset((prev) => prev + d)}
              onResetWeek={() => setWeekOffset(0)}
              entries={mealEntries}
              recipes={recipes}
              pantryItems={pantryItems}
              groceryItems={groceryItems}
              onSaveEntry={handleSaveMealEntry}
              onDeleteEntry={handleDeleteMealEntry}
              onOpenRecipe={(r) => setViewingRecipe(r)}
              onSaveGroceryItem={handleSaveGroceryItem}
              onBulkAddGrocery={handleBulkAddGrocery}
              onDeleteGroceryItem={handleDeleteGroceryItem}
              onPutAwayChecked={handlePutAwayChecked}
            />
          )}

          {/* TAB 3: Palate Lab */}
          {activeTab === 'palate' && (
            <PalateLabView
              items={palateItems}
              onSaveItem={handleSavePalateItem}
              onDeleteItem={handleDeletePalateItem}
            />
          )}

          {/* TAB 4: Latte Art Studio */}
          {activeTab === 'latte' && (
            <LatteArtView
              pours={lattePours}
              onSavePour={handleSaveLattePour}
              onDeletePour={handleDeleteLattePour}
            />
          )}

          {/* TAB 5: Field Guide Restaurant Dish Log */}
          {activeTab === 'dishes' && (
            <DishLogView
              dishes={dishes}
              fieldGuideSpots={fieldGuideSpots}
              onSaveDish={handleSaveDish}
              onDeleteDish={handleDeleteDish}
              onRecreateAsRecipe={handleRecreateDishAsRecipe}
            />
          )}

          {/* TAB 6: Recipe Grid */}
          {activeTab === 'recipes' &&
            (filteredRecipes.length > 0 ? (
              <div className="rec-grid">
                {filteredRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    catalogCode={catalogCodeMap.get(recipe.id) || 'ARC-KIT-000'}
                    onSelect={(r) => setViewingRecipe(r)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            ) : (
              <div className="rec-empty">
                <span className="rec-overline rec-accent">INDEX EMPTY</span>
                <h2 className="rec-empty-title">no entries found</h2>
                <p>
                  {searchQuery
                    ? `No dishes matched "${searchQuery}".`
                    : favoritesOnly || quickOnly || selectedTag !== 'All'
                    ? 'No recipes match the active filters.'
                    : 'Your culinary archive is empty. Add your first recipe to begin.'}
                </p>
                <button
                  type="button"
                  className="rec-btn-primary"
                  onClick={() => {
                    setEditingRecipe(null);
                    setIsImportOpen(true);
                  }}
                >
                  <Plus size={13} /> Add Recipe
                </button>
              </div>
            ))}
        </main>

        <footer className="rec-footer">
          <span>ARCHIVAL // KITCHEN</span>
          <span>FRIDGE, MEAL PLAN &amp; CULINARY INDEX</span>
        </footer>
      </div>

      {/* Recipe Detail Modal */}
      {viewingRecipe && (
        <RecipeModal
          recipe={viewingRecipe}
          catalogCode={catalogCodeMap.get(viewingRecipe.id) || 'ARC-KIT-000'}
          onClose={() => setViewingRecipe(null)}
          onStartCooking={(initialScale) => {
            setCookingState({ recipe: viewingRecipe, scale: initialScale });
            setViewingRecipe(null);
          }}
          onDeleteRecipe={handleDeleteRecipe}
          onEditRecipe={(r) => {
            setEditingRecipe(r);
            setViewingRecipe(null);
            setIsImportOpen(true);
          }}
        />
      )}

      {/* Full-Screen Cook Mode */}
      {cookingState && (
        <CookMode
          recipe={cookingState.recipe}
          initialScale={cookingState.scale}
          onClose={() => setCookingState(null)}
        />
      )}

      {/* Add / Edit / Import Modal */}
      {isImportOpen && (
        <ImportModal
          onClose={() => {
            setIsImportOpen(false);
            setEditingRecipe(null);
          }}
          onSaveRecipe={handleSaveRecipe}
          initialRecipe={editingRecipe}
        />
      )}

      {/* Culinary Suggestions Drawer */}
      {isSuggestionsOpen && (
        <SuggestionsDrawer
          recipes={recipes}
          onClose={() => setIsSuggestionsOpen(false)}
        />
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          onClose={() => setIsSettingsOpen(false)}
          onRecipesUpdated={updateRecipes}
        />
      )}
    </div>
  );
};

export default App;
