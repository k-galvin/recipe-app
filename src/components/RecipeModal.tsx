"use client";

import React, { useState, useMemo } from "react";
import { Recipe, Ingredient } from "@/types/recipe";

interface RecipeModalProps {
  recipe: Recipe;
  onClose: () => void;
  onStartCooking: () => void;
  onDeleteRecipe: (id: string) => void;
  onEditRecipe: (recipe: Recipe) => void;
}

export function RecipeModal({
  recipe,
  onClose,
  onStartCooking,
  onDeleteRecipe,
  onEditRecipe,
}: RecipeModalProps) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);

  const groupedIngredients = useMemo(() => {
    const groups: { section: string | null; items: Ingredient[] }[] = [];
    let currentGroup: { section: string | null; items: Ingredient[] } | null = null;

    for (const ing of recipe.ingredients) {
      const sec = ing.section?.trim() || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, items: [ing] };
        groups.push(currentGroup);
      } else {
        currentGroup.items.push(ing);
      }
    }
    return groups;
  }, [recipe.ingredients]);

  const groupedInstructions = useMemo(() => {
    const groups: { section: string | null; steps: typeof recipe.instructions }[] = [];
    let currentGroup: { section: string | null; steps: typeof recipe.instructions } | null = null;

    for (const step of recipe.instructions) {
      const sec = step.section?.trim() || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, steps: [step] };
        groups.push(currentGroup);
      } else {
        currentGroup.steps.push(step);
      }
    }
    return groups;
  }, [recipe.instructions]);

  return (
    <div className="fixed inset-0 z-40 bg-[#141312]/30 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#FAF9F7] w-full max-w-3xl border border-[#DFDAD0] shadow-xl my-auto max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="sticky top-0 z-10 bg-[#FAF8F4]/95 border-b border-[#DFDAD0] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#8E877C]">
              {recipe.source || "archive"}
            </span>
            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#5C5851] hover:text-[#141312] underline underline-offset-2"
              >
                original link ↗
              </a>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => onEditRecipe(recipe)}
              className="text-[#5C5851] hover:text-[#141312] underline underline-offset-2"
            >
              edit
            </button>
            <button
              onClick={() => setShowConfirmDelete(true)}
              className="text-[#8E877C] hover:text-red-800"
              title="Delete recipe"
            >
              delete
            </button>
            <button
              onClick={onClose}
              className="text-[#8E877C] hover:text-[#141312] text-sm ml-2"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1 p-6 sm:p-12 space-y-8">
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase text-[#8E877C] mb-2 flex items-center gap-2">
              {recipe.tags.map((t, idx) => (
                <span key={t}>
                  {t.toLowerCase()}{idx < recipe.tags.length - 1 ? " /" : ""}
                </span>
              ))}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-normal text-[#141312] leading-tight">
              {recipe.title}
            </h1>

            {recipe.summary && (
              <p className="mt-3 text-sm text-[#5C5851] leading-relaxed max-w-2xl font-light">
                {recipe.summary}
              </p>
            )}

            {recipe.sourceUrl ? (
              <p className="mt-2 text-xs text-[#8E877C]">
                Source:{" "}
                <a
                  href={recipe.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#141312] underline underline-offset-3 decoration-[#DFDAD0] hover:decoration-[#141312] transition-colors"
                >
                  {recipe.source || "Original Publication"} ↗
                </a>
              </p>
            ) : recipe.source ? (
              <p className="mt-2 text-xs text-[#8E877C]">
                Source: <span className="text-[#141312]">{recipe.source}</span>
              </p>
            ) : null}

            {/* Metrics */}
            <div className="mt-6 pt-3 pb-3 border-y border-[#DFDAD0] flex items-center gap-6 text-xs text-[#5C5851]">
              {recipe.prepTimeMinutes ? (
                <div>
                  <span className="font-medium text-[#141312]">{recipe.prepTimeMinutes}m</span> prep
                </div>
              ) : null}
              {recipe.cookTimeMinutes ? (
                <div>
                  <span className="font-medium text-[#141312]">{recipe.cookTimeMinutes}m</span> cook
                </div>
              ) : null}
              {totalMinutes > 0 ? (
                <div>
                  <span className="font-medium text-[#141312]">{totalMinutes}m</span> total
                </div>
              ) : null}
              <div>
                <span className="font-medium text-[#141312]">{recipe.servings}</span> {recipe.servings === 1 ? "portion" : "portions"}
              </div>
            </div>
          </div>

          {/* Understated Cook Mode trigger */}
          <div className="py-4 px-5 border border-[#DFDAD0] bg-[#F6F3EC] flex items-center justify-between">
            <span className="text-xs text-[#5C5851]">
              Screen stay-awake, ingredient scaling, and step timers.
            </span>
            <button
              onClick={onStartCooking}
              className="px-4 py-2 bg-[#141312] text-[#FAF8F4] text-xs hover:bg-[#2C2A29] tracking-wide transition-colors"
            >
              cook this recipe →
            </button>
          </div>

          {/* Hero Image */}
          {recipe.imageUrl && (
            <div className="border border-[#DFDAD0] aspect-16/9 bg-[#EEE9DF] overflow-hidden">
              <img
                src={recipe.imageUrl}
                alt={recipe.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Dual columns: Ingredients & Method */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-4">
            {/* Ingredients */}
            <div className="md:col-span-1 border-t border-[#DFDAD0] pt-4">
              <h3 className="font-editorial text-lg text-[#141312] mb-3">
                Ingredients
              </h3>
              <div className="space-y-4">
                {groupedIngredients.map((group, gIdx) => (
                  <div key={gIdx}>
                    {group.section && (
                      <h4 className="text-[10px] font-medium tracking-[0.15em] uppercase text-[#8E877C] mb-2 pt-1 border-b border-[#EFECE5] pb-1">
                        {group.section}
                      </h4>
                    )}
                    <ul className="space-y-2 text-xs text-[#2C2A29] leading-relaxed">
                      {group.items.map((ing) => (
                        <li key={ing.id} className="pb-1.5 border-b border-[#EFECE5] last:border-b-0">
                          {ing.originalText || `${ing.amount || ""} ${ing.unit || ""} ${ing.name}`.trim()}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {recipe.notes && (
                <div className="mt-6 pt-4 border-t border-[#DFDAD0]">
                  <span className="text-[10px] tracking-widest uppercase text-[#8E877C]">
                    Note
                  </span>
                  <p className="mt-1 text-xs text-[#5C5851] italic font-editorial leading-relaxed">
                    {recipe.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Method */}
            <div className="md:col-span-2 border-t border-[#DFDAD0] pt-4">
              <h3 className="font-editorial text-lg text-[#141312] mb-4">
                Method
              </h3>
              <div className="space-y-6">
                {groupedInstructions.map((group, gIdx) => (
                  <div key={gIdx} className={gIdx > 0 ? "pt-2" : ""}>
                    {group.section && (
                      <h4 className="text-[10px] font-medium tracking-[0.15em] uppercase text-[#8E877C] mb-3 pb-1 border-b border-[#EFECE5]">
                        {group.section}
                      </h4>
                    )}
                    <ol className="space-y-4">
                      {group.steps.map((step) => (
                        <li key={step.id} className="flex items-start gap-4 pb-4 border-b border-[#EFECE5] last:border-b-0">
                          <span className="font-editorial text-base text-[#8E877C] w-6 shrink-0">
                            {step.stepNumber}.
                          </span>
                          <div className="flex-1">
                            <p className="font-editorial text-base text-[#141312] leading-relaxed">
                              {step.instruction}
                            </p>
                            {step.timerMinutes && (
                              <span className="inline-block mt-2 text-[11px] text-[#5C5851] border border-[#D8D2C6] px-2 py-0.5">
                                {step.timerMinutes} mins
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Delete confirmation */}
        {showConfirmDelete && (
          <div className="p-4 bg-[#F5ECE9] border-t border-[#E3D1CC] flex items-center justify-between text-xs">
            <span className="text-red-900">Remove recipe from archive?</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="text-[#5C5851] hover:underline"
              >
                cancel
              </button>
              <button
                onClick={() => onDeleteRecipe(recipe.id)}
                className="px-3 py-1 bg-red-900 text-white"
              >
                confirm delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
