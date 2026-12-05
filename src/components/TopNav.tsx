import React from 'react';
import { Plus, Search, Settings, Sparkles, X } from 'lucide-react';

interface TopNavProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  recipeCount: number;
  cloudConnected: boolean;
  onOpenImport: () => void;
  onOpenSuggestions: () => void;
  onOpenSettings: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  searchQuery,
  onSearchChange,
  recipeCount,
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
          <span className="rec-brand-sub">RECIPES</span>
        </div>
      </div>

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

      <div className="rec-nav-right">
        <span className="rec-count-badge">
          <span className="dot">•</span>
          {recipeCount} {recipeCount === 1 ? 'entry' : 'entries'}
        </span>

        <button
          type="button"
          className="rec-icon-btn"
          onClick={onOpenSuggestions}
          title="Culinary Suggestions"
          aria-label="Open Culinary Suggestions"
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
