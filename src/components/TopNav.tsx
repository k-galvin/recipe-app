import React from 'react';
import {
  BookOpen,
  CalendarDays,
  Coffee,
  Heart,
  Plus,
  Refrigerator,
  Search,
  Settings,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import type { KitchenTab } from '../types/kitchen';

interface TopNavProps {
  activeTab: KitchenTab;
  onSelectTab: (tab: KitchenTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  recipeCount: number;
  pantryCount: number;
  groceryLeftCount: number;
  palateCount: number;
  latteCount: number;
  dishCount: number;
  cloudConnected: boolean;
  onOpenImport: () => void;
  onOpenSuggestions: () => void;
  onOpenSettings: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  recipeCount,
  pantryCount,
  groceryLeftCount,
  palateCount,
  latteCount,
  dishCount,
  cloudConnected,
  onOpenImport,
  onOpenSuggestions,
  onOpenSettings,
}) => {
  return (
    <header className="rec-topnav">
      <div className="rec-nav-left">
        <div className="rec-brand">
          <span className="rec-brand-dot" />
          <span className="rec-brand-name">ARCHIVAL</span>
          <span className="rec-brand-sep">//</span>
          <span className="rec-brand-sub">KITCHEN</span>
        </div>

        <nav className="kit-nav-tabs" aria-label="Kitchen sections">
          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'pantry' ? 'active' : ''}`}
            onClick={() => onSelectTab('pantry')}
          >
            <Refrigerator size={13} />
            <span>Larder</span>
            <span className="kit-tab-count">{pantryCount}</span>
          </button>

          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'planner' ? 'active' : ''}`}
            onClick={() => onSelectTab('planner')}
          >
            <CalendarDays size={13} />
            <span>Meal Plan</span>
            {groceryLeftCount > 0 && (
              <span className="kit-tab-count">{groceryLeftCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'palate' ? 'active' : ''}`}
            onClick={() => onSelectTab('palate')}
          >
            <Heart size={13} />
            <span>Palate Lab</span>
            {palateCount > 0 && (
              <span className="kit-tab-count">{palateCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'latte' ? 'active' : ''}`}
            onClick={() => onSelectTab('latte')}
          >
            <Coffee size={13} />
            <span>Latte Art</span>
            {latteCount > 0 && (
              <span className="kit-tab-count">{latteCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'dishes' ? 'active' : ''}`}
            onClick={() => onSelectTab('dishes')}
          >
            <Utensils size={13} />
            <span>Dish Log</span>
            {dishCount > 0 && (
              <span className="kit-tab-count">{dishCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`kit-nav-tab ${activeTab === 'recipes' ? 'active' : ''}`}
            onClick={() => onSelectTab('recipes')}
          >
            <BookOpen size={13} />
            <span>Recipes</span>
            <span className="kit-tab-count">{recipeCount}</span>
          </button>
        </nav>
      </div>

      {activeTab === 'recipes' && (
        <div className="rec-search-wrap">
          <Search size={13} className="rec-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search dishes, ingredients, tags..."
            className="rec-search-input"
            aria-label="Search recipes"
          />
          {searchQuery && (
            <button
              type="button"
              className="rec-search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}

      <div className="rec-nav-right">
        <button
          type="button"
          className="rec-icon-btn"
          onClick={onOpenSuggestions}
          title="Kitchen Notes & Ideas"
          aria-label="Open Kitchen Notes"
        >
          <Sparkles size={14} />
          <span className="rec-mono rec-nav-label" style={{ fontSize: '9px', letterSpacing: '0.16em' }}>
            NOTES
          </span>
        </button>

        <button
          type="button"
          className="rec-btn-outline-accent"
          onClick={onOpenImport}
        >
          <Plus size={13} />
          <span className="rec-nav-label">Add Recipe</span>
        </button>

        <button
          type="button"
          className={`rec-icon-btn ${cloudConnected ? 'cloud-active' : ''}`}
          onClick={onOpenSettings}
          title="Archive Settings & Sync"
          aria-label="Open Settings"
        >
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
};
