"use client";

import React, { useState } from "react";
import { Recipe } from "@/types/recipe";

interface RecipeCardProps {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export function RecipeCard({
  recipe,
  onSelect,
  onToggleFavorite,
}: RecipeCardProps) {
  const [imageError, setImageError] = useState(false);
  const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);

  return (
    <article
      onClick={() => onSelect(recipe)}
      className="group cursor-pointer flex flex-col bg-transparent transition-opacity hover:opacity-90"
    >
      {/* Photograph: Minimal rectangular frame, like an exhibition print */}
      <div className="relative aspect-4/3 w-full bg-[#E8E4DB] border border-[#DFDAD0] overflow-hidden mb-3">
        {recipe.imageUrl && !imageError ? (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-101"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F2ECE3]">
            <span className="font-editorial italic text-2xl text-[#8E877C]">
              mise
            </span>
          </div>
        )}

        {/* Favorite marker (discreet) */}
        <button
          onClick={(e) => onToggleFavorite(recipe.id, e)}
          className="absolute top-2.5 right-2.5 p-1.5 text-[#141312] bg-[#F6F3EC]/80 hover:bg-[#F6F3EC] backdrop-blur-xs transition-colors"
          title={recipe.favorite ? "Favorited" : "Favorite"}
          aria-label="Favorite"
        >
          <svg
            className={`w-3.5 h-3.5 ${recipe.favorite ? "fill-[#141312]" : "fill-none stroke-current"}`}
            viewBox="0 0 24 24"
            strokeWidth="1.25"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
            />
          </svg>
        </button>
      </div>

      {/* Meta text: Understated, literary */}
      <div className="flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#8E877C] mb-1">
            <span>{recipe.source || "Kitchen"}</span>
            {totalMinutes > 0 && <span>{totalMinutes} min</span>}
          </div>

          <h3 className="font-editorial text-lg sm:text-xl font-normal leading-snug text-[#141312] group-hover:underline underline-offset-4 decoration-[#8E877C]">
            {recipe.title}
          </h3>

          {recipe.summary && (
            <p className="mt-1 text-xs text-[#5C5851] line-clamp-2 leading-relaxed font-light">
              {recipe.summary}
            </p>
          )}
        </div>

        {/* Tags: quiet lowercase list, no colored badges */}
        <div className="mt-3 pt-2.5 border-t border-[#DFDAD0] flex items-center justify-between text-[11px] text-[#8E877C]">
          <span>
            {recipe.servings} {recipe.servings === 1 ? "portion" : "portions"}
          </span>
          <div className="flex items-center gap-1.5 italic font-editorial">
            {recipe.tags.slice(0, 2).map((t, idx) => (
              <span key={t}>
                {t.toLowerCase()}{idx < Math.min(recipe.tags.length - 1, 1) ? "," : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
