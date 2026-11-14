"use client";

import React from "react";

interface NavigationProps {
  onOpenImport: () => void;
  onOpenSettings: () => void;
  onOpenSuggestions: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  recipeCount: number;
}

export function Navigation({
  onOpenImport,
  onOpenSettings,
  onOpenSuggestions,
  searchQuery,
  onSearchChange,
  recipeCount,
}: NavigationProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F1EFEA]/95 backdrop-blur-xs border-b border-[#DFDAD0]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand identity: Apartamento / Atelier September print masthead */}
        <div className="flex items-baseline gap-2.5">
          <span className="font-editorial text-2xl sm:text-2xl font-normal text-[#121211] tracking-tight">
            mise
          </span>
          <span className="text-[10px] tracking-[0.2em] uppercase text-[#8E877C] font-normal hidden sm:inline">
            / recipe repository ({recipeCount})
          </span>
        </div>

        {/* Center: Quiet, understated search */}
        <div className="flex-1 max-w-xs relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search recipes, ingredients..."
            className="w-full bg-transparent text-xs text-[#1C1B19] placeholder-[#8E877C] py-1.5 px-0 border-b border-[#D8D2C6] focus:border-[#141312] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-[#8E877C] hover:text-[#141312]"
            >
              ✕
            </button>
          )}
        </div>

        {/* Actions: Understated typographic buttons (no SaaS pill buttons) */}
        <div className="flex items-center gap-3 sm:gap-5 text-xs">
          <button
            onClick={onOpenSuggestions}
            className="text-[#5C5851] hover:text-[#141312] tracking-wide transition-colors hidden sm:inline-flex items-center gap-1.5"
          >
            <span>pantry notes</span>
          </button>

          <button
            onClick={onOpenImport}
            className="px-3.5 py-1.5 text-xs text-[#FBF9F5] bg-[#141312] hover:bg-[#2C2A29] rounded-none tracking-wide transition-colors"
          >
            + add recipe
          </button>

          <button
            onClick={onOpenSettings}
            className="text-[#8E877C] hover:text-[#141312] transition-colors p-1"
            title="Settings"
            aria-label="Settings"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth="1.25"
            >
              <circle cx="12" cy="12" r="3" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
