"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Recipe } from "@/types/recipe";
import { getStoredRecipes, saveRecipes } from "@/lib/storage";
import {
  isSupabaseConfigured,
  fetchSupabaseRecipes,
  upsertSupabaseRecipe,
  deleteSupabaseRecipe,
} from "@/lib/supabase";
import { Navigation } from "@/components/Navigation";
import { RecipeCard } from "@/components/RecipeCard";
import { RecipeModal } from "@/components/RecipeModal";
import { CookMode } from "@/components/CookMode";
import { ImportModal } from "@/components/ImportModal";
import { SuggestionsDrawer } from "@/components/SuggestionsDrawer";
import { SettingsModal } from "@/components/SettingsModal";

const CORE_CATEGORIES = ["All", "Favorites", "Morning", "Bread", "Pastry", "Sweets", "Savory"];

export default function HomePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("All");

  // Active view states
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null);
  const [cookingRecipe, setCookingRecipe] = useState<Recipe | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  // Load recipes from local cache on mount & fetch authoritative data from Supabase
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
    }
  }, []);

  function updateRecipes(newRecipes: Recipe[]) {
    setRecipes(newRecipes);
    saveRecipes(newRecipes);
  }

  function handleSaveRecipe(recipeToSave: Recipe) {
    const exists = recipes.some((r) => r.id === recipeToSave.id);
    let updated: Recipe[];
    if (exists) {
      updated = recipes.map((r) => (r.id === recipeToSave.id ? recipeToSave : r));
    } else {
      updated = [recipeToSave, ...recipes];
    }
    updateRecipes(updated);
    if (viewingRecipe && viewingRecipe.id === recipeToSave.id) {
      setViewingRecipe(recipeToSave);
    }
    // Asynchronously push to Supabase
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

  // Extract all categories, prioritizing clean core categories
  const allCategories = useMemo(() => {
    const presentCore = CORE_CATEGORIES.filter((cat) => {
      if (cat === "All") return true;
      if (cat === "Favorites") return recipes.some((r) => r.favorite);
      return recipes.some((r) => r.tags.includes(cat));
    });
    // Append any user-created custom tags that are not in core categories
    const extraTags = new Set<string>();
    recipes.forEach((r) =>
      r.tags.forEach((t) => {
        if (!CORE_CATEGORIES.includes(t)) extraTags.add(t);
      })
    );
    return [...presentCore, ...Array.from(extraTags)];
  }, [recipes]);

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      // Tag filter
      if (selectedTag === "Favorites" && !recipe.favorite) return false;
      if (selectedTag !== "All" && selectedTag !== "Favorites" && !recipe.tags.includes(selectedTag)) {
        return false;
      }

      // Search query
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
  }, [recipes, selectedTag, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F1EFEA] text-[#121211] flex flex-col font-sans">
      {/* Top Navigation */}
      <Navigation
        onOpenImport={() => {
          setEditingRecipe(null);
          setIsImportOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSuggestions={() => setIsSuggestionsOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        recipeCount={recipes.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-14 space-y-10">
        {/* Editorial Masthead & Clean Category Index */}
        <div className="space-y-5 pb-5 border-b border-[#DFDAD0]">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-[#141312]">
              daytime cooking
            </h1>
            <p className="text-xs text-[#8E877C] tracking-wide font-light">
              a quiet repository of dishes, seasonal methods & notes
            </p>
          </div>

          {/* Clean, Wrap-Friendly Editorial Categories */}
          <nav aria-label="Recipe categories" className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs pt-1">
            {allCategories.map((cat) => {
              const count =
                cat === "All"
                  ? recipes.length
                  : cat === "Favorites"
                  ? recipes.filter((r) => r.favorite).length
                  : recipes.filter((r) => r.tags.includes(cat)).length;

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedTag(cat)}
                  className={`inline-flex items-center gap-1.5 transition-colors py-0.5 ${
                    selectedTag === cat
                      ? "text-[#141312] border-b border-[#141312] font-medium"
                      : "text-[#8E877C] hover:text-[#141312]"
                  }`}
                >
                  <span>{cat.toLowerCase()}</span>
                  <span className="text-[10px] text-[#A69E91] font-mono">
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Recipe Grid */}
        {filteredRecipes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10">
            {filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onSelect={(r) => setViewingRecipe(r)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="py-24 text-center space-y-3 max-w-md mx-auto">
            <span className="font-editorial italic text-2xl text-[#8E877C]">
              no entries found
            </span>
            <p className="text-xs text-[#5C5851] leading-relaxed font-light">
              {searchQuery
                ? `no dishes matched "${searchQuery}".`
                : "your repository is empty. import your first recipe above."}
            </p>
            <div className="pt-2">
              <button
                onClick={() => {
                  setEditingRecipe(null);
                  setIsImportOpen(true);
                }}
                className="px-4 py-2 bg-[#141312] text-[#FAF8F4] text-xs hover:bg-[#2C2A29]"
              >
                + add recipe
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Recipe Detail / Book Modal */}
      {viewingRecipe && (
        <RecipeModal
          recipe={viewingRecipe}
          onClose={() => setViewingRecipe(null)}
          onStartCooking={() => {
            setCookingRecipe(viewingRecipe);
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

      {/* Kitchen Cook Mode */}
      {cookingRecipe && (
        <CookMode
          recipe={cookingRecipe}
          onClose={() => setCookingRecipe(null)}
        />
      )}

      {/* Importer Modal */}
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

      {/* Pantry Notes / Variations Drawer */}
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

      {/* Print Editorial Colophon / Footer */}
      <footer className="mt-auto py-12 border-t border-[#DFDAD0] text-center text-xs text-[#8E877C] font-light">
        <span className="font-editorial text-sm text-[#121211]">mise</span> — copenhagen daytime kitchen repository
      </footer>
    </div>
  );
}
