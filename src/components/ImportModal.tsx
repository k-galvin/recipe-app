"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Recipe, Ingredient, InstructionStep } from "@/types/recipe";
import { parseRecipeFromTextFallback, parseWithGemini, extractTimerMinutes } from "@/lib/parser";
import { getStoredSettings } from "@/lib/storage";
import { uploadRecipeImage } from "@/lib/supabase";

interface ImportModalProps {
  onClose: () => void;
  onSaveRecipe: (recipe: Recipe) => void;
  initialRecipe?: Recipe | null;
}

// Convert ingredients array to human-editable text with section headers
function formatIngredientsToText(ingredients: Ingredient[]): string {
  let out = "";
  let currentSection: string | null = null;

  for (const ing of ingredients) {
    const sec = ing.section?.trim() || null;
    if (sec !== currentSection) {
      if (out.length > 0) out += "\n";
      out += `[${sec || "Main Ingredients"}]\n`;
      currentSection = sec;
    }
    const text = ing.originalText || ing.name || "";
    if (text) out += text + "\n";
  }
  return out.trim();
}

// Parse human-typed or pasted text (with optional [Section] or Section: headers) into structured Ingredient array
function parseIngredientsFromText(text: string): Ingredient[] {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const result: Ingredient[] = [];
  let currentSection: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeader =
      /^\[.+\]$/.test(line) ||
      /^#{1,4}\s+/.test(line) ||
      (line.endsWith(":") && !/^\d/.test(line)) ||
      line.toLowerCase().startsWith("for the ") ||
      /^(?:crust|dough|filling|glaze|frosting|sauce|dressing|topping|marinade|batter|fonduta|pasta|syrup|garnish):?$/i.test(line);

    if (isHeader) {
      const headerName = line.replace(/^[#*-\s]+/, "").replace(/[:\[\]]/g, "").trim();
      currentSection =
        headerName.toLowerCase() === "main" || headerName.toLowerCase() === "main ingredients"
          ? null
          : headerName;
      continue;
    }

    const cleaned = line.replace(/^[•*\-\d.]+\s*/, "").trim();
    if (cleaned.length > 0) {
      result.push({
        id: `ing-${Date.now()}-${i}`,
        name: cleaned,
        originalText: cleaned,
        section: currentSection,
      });
    }
  }
  return result;
}

// Convert instructions array to plain text with optional phase headers
function formatInstructionsToText(instructions: InstructionStep[]): string {
  let out = "";
  let currentSection: string | null = null;

  for (const s of instructions) {
    const sec = s.section?.trim() || null;
    if (sec && sec !== currentSection) {
      if (out.length > 0) out += "\n\n";
      out += `[${sec}]\n`;
      currentSection = sec;
    }
    if (out.length > 0 && !out.endsWith("\n\n") && !out.endsWith("\n")) {
      out += "\n\n";
    }
    out += `${s.stepNumber}. ${s.instruction}`;
  }
  return out.trim();
}

// Parse human-typed or pasted text into InstructionStep array with sections
function parseInstructionsFromText(text: string): InstructionStep[] {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const steps: InstructionStep[] = [];
  let stepNum = 1;
  let currentSection: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeader =
      /^\[.+\]$/.test(line) ||
      /^#{1,4}\s+/.test(line) ||
      (line.endsWith(":") && !/^\d/.test(line)) ||
      /^(?:build|mix|pan prep|room-temperature|room temperature|proof|bake|de-mold|cure|assemble|prep|finish|chill|cool|serve)(?:\s+.*)?$/i.test(line);

    if (isHeader) {
      const headerName = line.replace(/^[#*-\s]+/, "").replace(/^[:\s]+|[:\s]+$/g, "").replace(/^\[|\]$/g, "").trim();
      currentSection = headerName.toLowerCase() === "general" || headerName.toLowerCase() === "instructions" ? null : headerName;
      continue;
    }

    const cleaned = line.replace(/^[\d.)\-\s]+/, "").trim();
    if (cleaned.length > 2) {
      steps.push({
        id: `step-${Date.now()}-${stepNum}`,
        stepNumber: stepNum,
        instruction: cleaned,
        timerMinutes: extractTimerMinutes(cleaned),
        section: currentSection,
      });
      stepNum++;
    }
  }
  return steps;
}

export function ImportModal({
  onClose,
  onSaveRecipe,
  initialRecipe,
}: ImportModalProps) {
  const [activeTab, setActiveTab] = useState<"url" | "tiktok" | "text" | "manual">(
    initialRecipe ? "text" : "url"
  );
  const [urlInput, setUrlInput] = useState("");
  const [rawTextInput, setRawTextInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Edit / Preview Form State
  const [previewRecipe, setPreviewRecipe] = useState<Partial<Recipe> | null>(
    initialRecipe || null
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  // Editor mode toggles for ingredients & instructions
  const [ingredientEditMode, setIngredientEditMode] = useState<"visual" | "text">("visual");
  const [ingredientBulkText, setIngredientBulkText] = useState("");

  const [instructionEditMode, setInstructionEditMode] = useState<"visual" | "text">("visual");
  const [instructionBulkText, setInstructionBulkText] = useState("");

  // Keep bulk text in sync when entering text mode or when recipe updates
  useEffect(() => {
    if (previewRecipe?.ingredients) {
      setIngredientBulkText(formatIngredientsToText(previewRecipe.ingredients));
    }
    if (previewRecipe?.instructions) {
      setInstructionBulkText(formatInstructionsToText(previewRecipe.instructions));
    }
  }, [previewRecipe?.id]);

  useEffect(() => {
    if (initialRecipe) {
      setPreviewRecipe(initialRecipe);
      if (initialRecipe.ingredients) {
        setIngredientBulkText(formatIngredientsToText(initialRecipe.ingredients));
      }
      if (initialRecipe.instructions) {
        setInstructionBulkText(formatInstructionsToText(initialRecipe.instructions));
      }
    }
  }, [initialRecipe]);

  async function handleImageFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploadedUrl = await uploadRecipeImage(file);
      if (uploadedUrl) {
        setPreviewRecipe((prev) => ({ ...prev, imageUrl: uploadedUrl }));
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = event.target?.result as string;
          setPreviewRecipe((prev) => ({ ...prev, imageUrl: dataUrl }));
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.warn("Failed to process image:", err);
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleImportUrl() {
    if (!urlInput.trim()) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const settings = getStoredSettings();
      const res = await fetch("/api/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: urlInput.trim(),
          geminiKey: settings.geminiApiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse recipe from URL");
      setPreviewRecipe(data.recipe);
      if (data.recipe.ingredients) {
        setIngredientBulkText(formatIngredientsToText(data.recipe.ingredients));
      }
      if (data.recipe.instructions) {
        setInstructionBulkText(formatInstructionsToText(data.recipe.instructions));
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load recipe from this website.");
    } finally {
      setLoading(false);
    }
  }

  async function handleParseText() {
    if (!rawTextInput.trim()) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const settings = getStoredSettings();
      const res = await fetch("/api/parse-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: rawTextInput,
          apiKey: settings.geminiApiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse text");
      setPreviewRecipe(data.recipe);
      if (data.recipe.ingredients) {
        setIngredientBulkText(formatIngredientsToText(data.recipe.ingredients));
      }
      if (data.recipe.instructions) {
        setInstructionBulkText(formatInstructionsToText(data.recipe.instructions));
      }
    } catch (err: any) {
      console.warn("Parse failed, falling back to local parser:", err);
      const fallback = parseRecipeFromTextFallback(rawTextInput);
      setPreviewRecipe(fallback);
      if (fallback.ingredients) {
        setIngredientBulkText(formatIngredientsToText(fallback.ingredients));
      }
      if (fallback.instructions) {
        setInstructionBulkText(formatInstructionsToText(fallback.instructions));
      }
    } finally {
      setLoading(false);
    }
  }

  function handleStartBlankRecipe() {
    setActiveTab("manual");
    const blank: Partial<Recipe> = {
      title: "",
      summary: "",
      source: "Personal Kitchen",
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      servings: 2,
      tags: ["Savory"],
      ingredients: [
        { id: `ing-${Date.now()}-1`, name: "", originalText: "", section: null },
      ],
      instructions: [
        { id: `step-${Date.now()}-1`, stepNumber: 1, instruction: "" },
      ],
    };
    setPreviewRecipe(blank);
    setIngredientBulkText("");
    setInstructionBulkText("");
  }

  // Switch ingredient view mode while syncing text
  function toggleIngredientMode(mode: "visual" | "text") {
    if (mode === "text") {
      setIngredientBulkText(formatIngredientsToText(previewRecipe?.ingredients || []));
    } else {
      const updated = parseIngredientsFromText(ingredientBulkText);
      setPreviewRecipe((prev) => (prev ? { ...prev, ingredients: updated } : null));
    }
    setIngredientEditMode(mode);
  }

  // Switch instruction view mode while syncing text
  function toggleInstructionMode(mode: "visual" | "text") {
    if (mode === "text") {
      setInstructionBulkText(formatInstructionsToText(previewRecipe?.instructions || []));
    } else {
      const updated = parseInstructionsFromText(instructionBulkText);
      setPreviewRecipe((prev) => (prev ? { ...prev, instructions: updated } : null));
    }
    setInstructionEditMode(mode);
  }

  function handleCommitSave() {
    if (!previewRecipe || !previewRecipe.title) return;

    // Flush any text-mode edits into previewRecipe before saving
    let finalIngredients = previewRecipe.ingredients || [];
    if (ingredientEditMode === "text") {
      finalIngredients = parseIngredientsFromText(ingredientBulkText);
    }

    let finalInstructions = previewRecipe.instructions || [];
    if (instructionEditMode === "text") {
      finalInstructions = parseInstructionsFromText(instructionBulkText);
    }

    const recipeToSave: Recipe = {
      id: initialRecipe?.id || `recipe-${Date.now()}`,
      title: previewRecipe.title.trim(),
      summary: previewRecipe.summary?.trim() || "",
      source: previewRecipe.source?.trim() || (activeTab === "tiktok" ? "TikTok" : "Personal Archive"),
      sourceUrl: previewRecipe.sourceUrl || (activeTab === "url" ? urlInput : undefined),
      prepTimeMinutes: previewRecipe.prepTimeMinutes || 10,
      cookTimeMinutes: previewRecipe.cookTimeMinutes || 15,
      servings: previewRecipe.servings || 2,
      tags: previewRecipe.tags && previewRecipe.tags.length > 0 ? previewRecipe.tags : ["Savory"],
      imageUrl: previewRecipe.imageUrl || "",
      ingredients: finalIngredients,
      instructions: finalInstructions,
      notes: previewRecipe.notes || "",
      createdAt: initialRecipe?.createdAt || new Date().toISOString(),
      favorite: initialRecipe?.favorite || false,
    };

    onSaveRecipe(recipeToSave);
    onClose();
  }

  // Group ingredients by sequential sections for the visual editor
  const groupedIngredients = useMemo(() => {
    const groups: { section: string | null; items: Ingredient[] }[] = [];
    let currentGroup: { section: string | null; items: Ingredient[] } | null = null;

    for (const ing of previewRecipe?.ingredients || []) {
      const sec = ing.section?.trim() || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, items: [ing] };
        groups.push(currentGroup);
      } else {
        currentGroup.items.push(ing);
      }
    }
    return groups;
  }, [previewRecipe?.ingredients]);

  // All distinct section names currently in use
  const allSectionNames = useMemo(() => {
    const names = new Set<string>();
    for (const ing of previewRecipe?.ingredients || []) {
      if (ing.section?.trim()) names.add(ing.section.trim());
    }
    return Array.from(names);
  }, [previewRecipe?.ingredients]);

  return (
    <div className="fixed inset-0 z-50 bg-[#141312]/30 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#FAF8F4] w-full max-w-2xl border border-[#DFDAD0] shadow-xl my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DFDAD0] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-normal text-[#141312]">
              {initialRecipe ? "Edit Recipe" : "Add to Archive"}
            </h2>
            <p className="text-xs text-[#8E877C]">
              Paste from food blogs, TikTok, raw notes, or compose from scratch.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-xs text-[#8E877C] hover:text-[#141312]"
          >
            ✕
          </button>
        </div>

        {/* Tab switchers if not currently previewing */}
        {!previewRecipe && (
          <div className="flex border-b border-[#DFDAD0] bg-[#F6F3EC] text-xs">
            <button
              onClick={() => setActiveTab("url")}
              className={`flex-1 py-2.5 text-center transition-colors ${
                activeTab === "url"
                  ? "border-b-2 border-[#141312] font-medium text-[#141312] bg-[#FAF8F4]"
                  : "text-[#8E877C] hover:text-[#141312]"
              }`}
            >
              Web Link (URL)
            </button>
            <button
              onClick={() => setActiveTab("text")}
              className={`flex-1 py-2.5 text-center transition-colors ${
                activeTab === "text"
                  ? "border-b-2 border-[#141312] font-medium text-[#141312] bg-[#FAF8F4]"
                  : "text-[#8E877C] hover:text-[#141312]"
              }`}
            >
              Paste Text / Notes
            </button>
            <button
              onClick={() => setActiveTab("tiktok")}
              className={`flex-1 py-2.5 text-center transition-colors ${
                activeTab === "tiktok"
                  ? "border-b-2 border-[#141312] font-medium text-[#141312] bg-[#FAF8F4]"
                  : "text-[#8E877C] hover:text-[#141312]"
              }`}
            >
              TikTok / Video
            </button>
            <button
              onClick={handleStartBlankRecipe}
              className="flex-1 py-2.5 text-center text-[#5C5851] hover:text-[#141312] transition-colors border-l border-[#DFDAD0]"
            >
              + Blank Recipe
            </button>
          </div>
        )}

        {/* Content Area */}
        <div className="p-6 overflow-y-auto flex-1">
          {errorMessage && (
            <div className="mb-4 p-3 border border-red-200 bg-red-50 text-xs text-red-800">
              {errorMessage}
            </div>
          )}

          {!previewRecipe ? (
            <div className="space-y-4">
              {activeTab === "url" && (
                <div>
                  <label className="block text-[11px] tracking-wider uppercase text-[#8E877C] mb-1.5">
                    Recipe Webpage URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://cooking.nytimes.com/... or any food blog"
                      className="flex-1 bg-white border border-[#D8D2C6] px-3 py-2 text-xs text-[#141312] placeholder-[#8E877C] focus:border-[#141312] focus:outline-none"
                    />
                    <button
                      onClick={handleImportUrl}
                      disabled={loading || !urlInput.trim()}
                      className="px-4 py-2 text-xs text-[#FAF8F4] bg-[#141312] hover:bg-[#2C2A29] disabled:opacity-40 transition-colors shrink-0"
                    >
                      {loading ? "reading..." : "extract"}
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-[#8E877C]">
                    Extracts ingredients (including sections like dough, filling, sauce) and directions directly from the recipe data.
                  </p>
                </div>
              )}

              {(activeTab === "tiktok" || activeTab === "text") && (
                <div>
                  <label className="block text-[11px] tracking-wider uppercase text-[#8E877C] mb-1.5">
                    {activeTab === "tiktok"
                      ? "Paste TikTok Caption or Transcript"
                      : "Paste Recipe Text or Culinary Notes"}
                  </label>
                  <textarea
                    rows={8}
                    value={rawTextInput}
                    onChange={(e) => setRawTextInput(e.target.value)}
                    placeholder={
                      activeTab === "tiktok"
                        ? "Paste the text from the TikTok caption or video transcript here..."
                        : "Paste recipe text. Section headers like 'For the dough:' or '[Filling]' are supported automatically."
                    }
                    className="w-full bg-white border border-[#D8D2C6] p-3 text-xs text-[#141312] placeholder-[#8E877C] focus:border-[#141312] focus:outline-none font-mono"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={handleParseText}
                      disabled={loading || !rawTextInput.trim()}
                      className="px-5 py-2 text-xs text-[#FAF8F4] bg-[#141312] hover:bg-[#2C2A29] disabled:opacity-40 transition-colors"
                    >
                      {loading ? "structuring..." : "format recipe"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Review & Edit parsed recipe */
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-2 border-b border-[#DFDAD0]">
                <span className="text-[10px] tracking-widest uppercase text-[#8E877C]">
                  Review & Edit Recipe
                </span>
                {!initialRecipe && (
                  <button
                    onClick={() => setPreviewRecipe(null)}
                    className="text-xs text-[#5C5851] hover:underline"
                  >
                    ← back
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={previewRecipe.title || ""}
                  onChange={(e) => setPreviewRecipe({ ...previewRecipe, title: e.target.value })}
                  placeholder="e.g. Cardamom Morning Buns"
                  className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-sm font-editorial text-[#141312]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Prep Mins
                  </label>
                  <input
                    type="number"
                    value={previewRecipe.prepTimeMinutes || 10}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, prepTimeMinutes: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#D8D2C6] px-2.5 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Cook Mins
                  </label>
                  <input
                    type="number"
                    value={previewRecipe.cookTimeMinutes || 15}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, cookTimeMinutes: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#D8D2C6] px-2.5 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Portions
                  </label>
                  <input
                    type="number"
                    value={previewRecipe.servings || 2}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, servings: parseInt(e.target.value) || 1 })}
                    className="w-full bg-white border border-[#D8D2C6] px-2.5 py-1 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Source / Creator / Book
                  </label>
                  <input
                    type="text"
                    value={previewRecipe.source || ""}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, source: e.target.value })}
                    placeholder="e.g. Recipe Keeper, Atelier September, NYT"
                    className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#5C5851]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Original Recipe Link (URL)
                  </label>
                  <input
                    type="url"
                    value={previewRecipe.sourceUrl || ""}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, sourceUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#5C5851]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Category Tag (e.g. Morning, Bread, Pastry, Sweets, Savory)
                  </label>
                  <input
                    type="text"
                    value={(previewRecipe.tags || []).join(", ")}
                    onChange={(e) =>
                      setPreviewRecipe({
                        ...previewRecipe,
                        tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
                      })
                    }
                    placeholder="Morning, Pastry, Bread, etc."
                    className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#5C5851]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                    Short Description / Summary
                  </label>
                  <input
                    type="text"
                    value={previewRecipe.summary || ""}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, summary: e.target.value })}
                    placeholder="Quiet editorial description..."
                    className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#5C5851]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                  Dish Photograph
                </label>
                <div className="flex items-start gap-3">
                  {previewRecipe.imageUrl && (
                    <div className="w-16 h-16 border border-[#DFDAD0] overflow-hidden shrink-0 bg-[#E8E4DB]">
                      <img
                        src={previewRecipe.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 text-xs text-[#141312] bg-white border border-[#D8D2C6] hover:border-[#141312] transition-colors inline-flex items-center gap-1.5">
                        <span>{uploadingImage ? "uploading..." : "Choose Photo (Camera / Files)"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileSelect}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                      </label>
                      {previewRecipe.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewRecipe({ ...previewRecipe, imageUrl: "" })}
                          className="text-xs text-[#8E877C] hover:text-red-800"
                        >
                          remove
                        </button>
                      )}
                    </div>

                    <input
                      type="url"
                      value={previewRecipe.imageUrl || ""}
                      onChange={(e) => setPreviewRecipe({ ...previewRecipe, imageUrl: e.target.value })}
                      placeholder="or paste web image link: https://..."
                      className="w-full bg-white border border-[#D8D2C6] px-3 py-1 text-xs text-[#5C5851]"
                    />
                  </div>
                </div>
              </div>

              {/* INGREDIENTS SECTION (with grouping & text paste support) */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] uppercase tracking-wider text-[#8E877C]">
                      Ingredients ({previewRecipe.ingredients?.length || 0})
                    </label>
                    {allSectionNames.length > 0 && (
                      <span className="text-[10px] text-[#8E877C] bg-[#ECE7DC] px-1.5 py-0.5">
                        {allSectionNames.length} {allSectionNames.length === 1 ? "section" : "sections"}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {/* View Switcher: List vs Quick Text */}
                    <div className="inline-flex border border-[#D8D2C6] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => toggleIngredientMode("visual")}
                        className={`px-2 py-0.5 text-[11px] ${
                          ingredientEditMode === "visual"
                            ? "bg-[#141312] text-white font-medium"
                            : "text-[#5C5851] hover:text-[#141312]"
                        }`}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleIngredientMode("text")}
                        className={`px-2 py-0.5 text-[11px] ${
                          ingredientEditMode === "text"
                            ? "bg-[#141312] text-white font-medium"
                            : "text-[#5C5851] hover:text-[#141312]"
                        }`}
                      >
                        Paste / Text
                      </button>
                    </div>

                    {ingredientEditMode === "visual" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const newSection = prompt("Enter section name (e.g. Dough, Filling, Glaze):");
                            if (newSection && newSection.trim()) {
                              const newIng: Ingredient = {
                                id: `ing-${Date.now()}`,
                                name: "",
                                originalText: "",
                                section: newSection.trim(),
                              };
                              setPreviewRecipe({
                                ...previewRecipe,
                                ingredients: [...(previewRecipe.ingredients || []), newIng],
                              });
                            }
                          }}
                          className="text-[11px] text-[#5C5851] hover:text-[#141312] underline underline-offset-2"
                        >
                          + add section
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const lastSection = previewRecipe.ingredients?.slice(-1)[0]?.section || null;
                            const newIng: Ingredient = {
                              id: `ing-${Date.now()}`,
                              name: "",
                              originalText: "",
                              section: lastSection,
                            };
                            setPreviewRecipe({
                              ...previewRecipe,
                              ingredients: [...(previewRecipe.ingredients || []), newIng],
                            });
                          }}
                          className="text-[11px] text-[#5C5851] hover:text-[#141312] underline underline-offset-2"
                        >
                          + add item
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {ingredientEditMode === "text" ? (
                  <div>
                    <textarea
                      rows={9}
                      value={ingredientBulkText}
                      onChange={(e) => setIngredientBulkText(e.target.value)}
                      placeholder={`[For the Dough]\n300g flour\n150g cold butter\n\n[For the Filling]\n4 apples\n50g brown sugar\n1 tsp cinnamon`}
                      className="w-full bg-white border border-[#D8D2C6] p-3 text-xs text-[#141312] font-mono leading-relaxed focus:border-[#141312] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#8E877C]">
                      Tip: Group sections by wrapping them in brackets (e.g. <code className="bg-[#EEE9DF] px-1">[Dough]</code>) or ending with a colon (e.g. <code className="bg-[#EEE9DF] px-1">Filling:</code>).
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto bg-white p-3 border border-[#D8D2C6]">
                    {groupedIngredients.length === 0 ? (
                      <div className="text-center py-4 text-xs text-[#8E877C]">
                        No ingredients added yet. Click <strong>+ add item</strong> or <strong>Paste / Text</strong> above.
                      </div>
                    ) : (
                      groupedIngredients.map((group, gIdx) => (
                        <div key={gIdx} className="border border-[#EFECE5] p-2 bg-[#FAF8F4]/50">
                          {/* Section Header Controls */}
                          <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-[#EFECE5]">
                            <div className="flex items-center gap-1.5 flex-1">
                              <span className="text-[10px] uppercase tracking-wider text-[#8E877C] shrink-0">
                                Section:
                              </span>
                              <input
                                type="text"
                                value={group.section || ""}
                                onChange={(e) => {
                                  const newSec = e.target.value.trim() || null;
                                  const updated = (previewRecipe.ingredients || []).map((ing) => {
                                    if (group.items.some((item) => item.id === ing.id)) {
                                      return { ...ing, section: newSec };
                                    }
                                    return ing;
                                  });
                                  setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                }}
                                placeholder="Main / No section"
                                className="text-xs font-medium text-[#141312] bg-white border border-[#D8D2C6] px-2 py-0.5 w-48 focus:border-[#141312] focus:outline-none"
                              />
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const newIng: Ingredient = {
                                    id: `ing-${Date.now()}`,
                                    name: "",
                                    originalText: "",
                                    section: group.section,
                                  };
                                  // Insert after the last item of this group
                                  const lastItem = group.items[group.items.length - 1];
                                  const all = [...(previewRecipe.ingredients || [])];
                                  const lastIdx = all.findIndex((i) => i.id === lastItem.id);
                                  all.splice(lastIdx + 1, 0, newIng);
                                  setPreviewRecipe({ ...previewRecipe, ingredients: all });
                                }}
                                className="text-[10px] text-[#5C5851] hover:text-[#141312] underline"
                              >
                                + item to section
                              </button>
                              {group.section && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = (previewRecipe.ingredients || []).map((ing) => {
                                      if (group.items.some((item) => item.id === ing.id)) {
                                        return { ...ing, section: null };
                                      }
                                      return ing;
                                    });
                                    setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                  }}
                                  className="text-[10px] text-[#8E877C] hover:text-red-700"
                                  title="Clear section header"
                                >
                                  clear section
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Items in this section */}
                          <div className="space-y-1.5">
                            {group.items.map((ing) => {
                              const overallIndex = (previewRecipe.ingredients || []).findIndex(
                                (i) => i.id === ing.id
                              );
                              return (
                                <div key={ing.id} className="flex items-center gap-2 text-xs">
                                  <span className="text-[#8E877C] w-4 shrink-0">
                                    {overallIndex + 1}.
                                  </span>
                                  <input
                                    type="text"
                                    value={ing.originalText || ing.name}
                                    onChange={(e) => {
                                      const updated = [...(previewRecipe.ingredients || [])];
                                      updated[overallIndex] = {
                                        ...updated[overallIndex],
                                        name: e.target.value,
                                        originalText: e.target.value,
                                      };
                                      setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                    }}
                                    placeholder="e.g. 250g all-purpose flour"
                                    className="flex-1 bg-white border border-[#E5E0D5] px-2 py-1 text-[#141312] focus:border-[#141312] focus:outline-none"
                                  />

                                  {/* Section selector dropdown */}
                                  <select
                                    value={ing.section || ""}
                                    onChange={(e) => {
                                      const newSec = e.target.value || null;
                                      const updated = [...(previewRecipe.ingredients || [])];
                                      updated[overallIndex] = {
                                        ...updated[overallIndex],
                                        section: newSec,
                                      };
                                      setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                    }}
                                    className="text-[10px] text-[#5C5851] bg-white border border-[#E5E0D5] px-1 py-1 max-w-[90px]"
                                    title="Assign to section"
                                  >
                                    <option value="">No section</option>
                                    {allSectionNames.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = (previewRecipe.ingredients || []).filter(
                                        (i) => i.id !== ing.id
                                      );
                                      setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                    }}
                                    className="text-[#8E877C] hover:text-red-800 px-1"
                                    title="Delete line"
                                  >
                                    ✕
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* METHOD INSTRUCTIONS SECTION */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#8E877C]">
                    Method Steps ({previewRecipe.instructions?.length || 0})
                  </label>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="inline-flex border border-[#D8D2C6] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => toggleInstructionMode("visual")}
                        className={`px-2 py-0.5 text-[11px] ${
                          instructionEditMode === "visual"
                            ? "bg-[#141312] text-white font-medium"
                            : "text-[#5C5851] hover:text-[#141312]"
                        }`}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleInstructionMode("text")}
                        className={`px-2 py-0.5 text-[11px] ${
                          instructionEditMode === "text"
                            ? "bg-[#141312] text-white font-medium"
                            : "text-[#5C5851] hover:text-[#141312]"
                        }`}
                      >
                        Paste / Text
                      </button>
                    </div>

                    {instructionEditMode === "visual" && (
                      <button
                        type="button"
                        onClick={() => {
                          const stepCount = (previewRecipe.instructions?.length || 0) + 1;
                          const newStep: InstructionStep = {
                            id: `step-${Date.now()}`,
                            stepNumber: stepCount,
                            instruction: "",
                          };
                          setPreviewRecipe({
                            ...previewRecipe,
                            instructions: [...(previewRecipe.instructions || []), newStep],
                          });
                        }}
                        className="text-[11px] text-[#5C5851] hover:text-[#141312] underline"
                      >
                        + add step
                      </button>
                    )}
                  </div>
                </div>

                {instructionEditMode === "text" ? (
                  <div>
                    <textarea
                      rows={8}
                      value={instructionBulkText}
                      onChange={(e) => setInstructionBulkText(e.target.value)}
                      placeholder={`1. Mix the dry ingredients together in a bowl.\n\n2. Add cold butter and knead until smooth.\n\n3. Bake at 375F for 25 minutes.`}
                      className="w-full bg-white border border-[#D8D2C6] p-3 text-xs text-[#141312] font-mono leading-relaxed focus:border-[#141312] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#8E877C]">
                      Separate steps with numbers (e.g. 1., 2.) or blank lines. Timers (e.g. "for 20 minutes") are automatically detected.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto bg-white p-3 border border-[#D8D2C6]">
                    {previewRecipe.instructions?.map((step, i) => (
                      <div key={step.id} className="border border-[#EFECE5] p-2 bg-[#FAF8F4]/30 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 flex-1">
                            <span className="text-[#8E877C] font-editorial text-sm w-4 shrink-0">
                              {i + 1}.
                            </span>
                            <input
                              type="text"
                              value={step.section || ""}
                              onChange={(e) => {
                                const updated = [...(previewRecipe.instructions || [])];
                                updated[i] = { ...updated[i], section: e.target.value.trim() || null };
                                setPreviewRecipe({ ...previewRecipe, instructions: updated });
                              }}
                              placeholder="Phase / Step header (e.g. Build Levain, Mix Dough, Bake)"
                              className="text-[11px] text-[#5C5851] bg-white border border-[#E5E0D5] px-1.5 py-0.5 w-60 focus:border-[#141312] focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (previewRecipe.instructions || [])
                                .filter((_, idx) => idx !== i)
                                .map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
                              setPreviewRecipe({ ...previewRecipe, instructions: updated });
                            }}
                            className="text-[#8E877C] hover:text-red-800 px-1"
                            title="Delete step"
                          >
                            ✕
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={step.instruction}
                          onChange={(e) => {
                            const updated = [...(previewRecipe.instructions || [])];
                            const text = e.target.value;
                            updated[i] = {
                              ...updated[i],
                              instruction: text,
                              timerMinutes: extractTimerMinutes(text),
                            };
                            setPreviewRecipe({ ...previewRecipe, instructions: updated });
                          }}
                          placeholder="Describe the technique for this step..."
                          className="w-full bg-white border border-[#DFDAD0] p-1.5 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chef / Baker Notes */}
              <div className="pt-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                  Baker / Chef Notes & Substitutions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={previewRecipe.notes || ""}
                  onChange={(e) => setPreviewRecipe({ ...previewRecipe, notes: e.target.value })}
                  placeholder="e.g. Adapted from Atelier September. Do not slice until fully cooled..."
                  className="w-full bg-white border border-[#D8D2C6] p-2 text-xs text-[#5C5851] focus:border-[#141312] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {previewRecipe && (
          <div className="px-6 py-3.5 bg-[#F6F3EC] border-t border-[#DFDAD0] flex items-center justify-end gap-4 text-xs">
            <button
              onClick={onClose}
              className="text-[#5C5851] hover:underline"
            >
              cancel
            </button>
            <button
              onClick={handleCommitSave}
              className="px-4 py-2 bg-[#141312] text-[#FAF8F4] hover:bg-[#2C2A29] transition-colors"
            >
              save to archive
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
