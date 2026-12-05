import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Heart, Plus, Search } from 'lucide-react';
import type { Recipe } from './types/recipe';
import { getStoredRecipes, saveRecipes } from './lib/storage';
import {
  isSupabaseConfigured,
  fetchSupabaseRecipes,
  upsertSupabaseRecipe,
  deleteSupabaseRecipe,
  getSupabaseSession,
  onSupabaseAuthChange,
} from './lib/supabase';
import { Spine } from './components/Spine';
import { TopNav } from './components/TopNav';
import { RecipeCard } from './components/RecipeCard';
import { RecipeModal } from './components/RecipeModal';
import { CookMode } from './components/CookMode';
import { ImportModal } from './components/ImportModal';
import { SuggestionsDrawer } from './components/SuggestionsDrawer';
import { SettingsModal } from './components/SettingsModal';
import './styles/recipes.scss';

const CORE_CATEGORIES = ['All', 'Morning', 'Bread', 'Pastry', 'Sweets', 'Savory'];

export interface RecipesAppProps {
  embedded?: boolean;
}

export const App: React.FC<RecipesAppProps> = ({ embedded = false }) => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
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

  useEffect(() => {
    const cached = getStoredRecipes();
    if (cached.length > 0) {
      setRecipes(cached);
    }

    if (isSupabaseConfigured()) {
      fetchSupabaseRecipes().then((remoteRecipes) => {
        if (remoteRecipes !== null) {
          setRecipes(remoteRecipes);
          saveRecipes(remoteRecipes);
        }
      });

      getSupabaseSession().then((s) => setCloudConnected(!!s?.user));
      return onSupabaseAuthChange((s) => setCloudConnected(!!s?.user));
    }
  }, []);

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

  // Map each recipe to a stable archival catalog code (ARC-REC-001 ...)
  const catalogCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    recipes.forEach((r, idx) => {
      map.set(r.id, `ARC-REC-${String(idx + 1).padStart(3, '0')}`);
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

  const spineLabel = favoritesOnly ? 'FAVORITES' : quickOnly ? 'QUICK' : selectedTag.toUpperCase();

  return (
    <div className={`recipes-app ${embedded ? 'is-embedded' : ''}`}>
      {!embedded && <Spine currentViewLabel={spineLabel} />}

      <div className="rec-shell">
        <TopNav
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          recipeCount={recipes.length}
          cloudConnected={cloudConnected}
          onOpenImport={() => {
            setEditingRecipe(null);
            setIsImportOpen(true);
          }}
          onOpenSuggestions={() => setIsSuggestionsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="rec-main">
          {/* Editorial Masthead & Filter Index */}
          <section className="rec-masthead">
            <div className="rec-masthead-top">
              <div>
                <span className="rec-overline rec-accent">ARCHIVAL // RECIPES</span>
                <h1 className="rec-title">Culinary Index</h1>
              </div>
              <p className="rec-subtitle">
                a quiet repository of dishes, seasonal methods &amp; kitchen notes
              </p>
            </div>

            {/* Mobile Search */}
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

            {/* Category Pills + Favorite/Quick Quick Filters */}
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
          </section>

          {/* Recipe Grid */}
          {filteredRecipes.length > 0 ? (
            <div className="rec-grid">
              {filteredRecipes.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  catalogCode={catalogCodeMap.get(recipe.id) || 'ARC-REC-000'}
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
          )}
        </main>

        <footer className="rec-footer">
          <span>ARCHIVAL // RECIPES</span>
          <span>PERSONAL CULINARY ARCHIVE</span>
        </footer>
      </div>

      {/* Recipe Detail Modal */}
      {viewingRecipe && (
        <RecipeModal
          recipe={viewingRecipe}
          catalogCode={catalogCodeMap.get(viewingRecipe.id) || 'ARC-REC-000'}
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
