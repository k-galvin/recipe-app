"use client";

import React, { useState } from "react";
import { Recipe, Ingredient, InstructionStep } from "@/types/recipe";
import { parseRecipeFromTextFallback, parseWithGemini } from "@/lib/parser";
import { getStoredSettings } from "@/lib/storage";
import { uploadRecipeImage } from "@/lib/supabase";

interface ImportModalProps {
  onClose: () => void;
  onSaveRecipe: (recipe: Recipe) => void;
  initialRecipe?: Recipe | null;
}

export function ImportModal({
  onClose,
  onSaveRecipe,
  initialRecipe,
}: ImportModalProps) {
  const [activeTab, setActiveTab] = useState<"url" | "tiktok" | "text">(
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

  async function handleImageFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      // 1. Try uploading to Supabase Storage
      const uploadedUrl = await uploadRecipeImage(file);
      if (uploadedUrl) {
        setPreviewRecipe((prev) => ({ ...prev, imageUrl: uploadedUrl }));
      } else {
        // Fallback: read file into data URL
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
    } catch (err: any) {
      console.warn("Parse failed, falling back to local parser:", err);
      const fallback = parseRecipeFromTextFallback(rawTextInput);
      setPreviewRecipe(fallback);
    } finally {
      setLoading(false);
    }
  }

  function handleCommitSave() {
    if (!previewRecipe || !previewRecipe.title) return;

    const recipeToSave: Recipe = {
      id: initialRecipe?.id || `recipe-${Date.now()}`,
      title: previewRecipe.title.trim(),
      summary: previewRecipe.summary?.trim() || "",
      source: previewRecipe.source?.trim() || (activeTab === "tiktok" ? "TikTok" : "Personal Archive"),
      sourceUrl: previewRecipe.sourceUrl || (activeTab === "url" ? urlInput : undefined),
      prepTimeMinutes: previewRecipe.prepTimeMinutes || 10,
      cookTimeMinutes: previewRecipe.cookTimeMinutes || 15,
      servings: previewRecipe.servings || 2,
      tags: previewRecipe.tags && previewRecipe.tags.length > 0 ? previewRecipe.tags : ["Kitchen"],
      imageUrl: previewRecipe.imageUrl || "",
      ingredients: previewRecipe.ingredients || [],
      instructions: previewRecipe.instructions || [],
      notes: previewRecipe.notes || "",
      createdAt: initialRecipe?.createdAt || new Date().toISOString(),
      favorite: initialRecipe?.favorite || false,
    };

    onSaveRecipe(recipeToSave);
    onClose();
  }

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
              Paste from TikTok, food blogs, or raw culinary notes.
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
              onClick={() => setActiveTab("tiktok")}
              className={`flex-1 py-2.5 text-center transition-colors ${
                activeTab === "tiktok"
                  ? "border-b-2 border-[#141312] font-medium text-[#141312] bg-[#FAF8F4]"
                  : "text-[#8E877C] hover:text-[#141312]"
              }`}
            >
              TikTok / Video Caption
            </button>
            <button
              onClick={() => setActiveTab("text")}
              className={`flex-1 py-2.5 text-center transition-colors ${
                activeTab === "text"
                  ? "border-b-2 border-[#141312] font-medium text-[#141312] bg-[#FAF8F4]"
                  : "text-[#8E877C] hover:text-[#141312]"
              }`}
            >
              Paste Notes / Gemini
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
                    Extracts ingredients and directions directly from the recipe data, stripping all advertisements and life stories.
                  </p>
                </div>
              )}

              {(activeTab === "tiktok" || activeTab === "text") && (
                <div>
                  <label className="block text-[11px] tracking-wider uppercase text-[#8E877C] mb-1.5">
                    {activeTab === "tiktok"
                      ? "Paste TikTok Caption or Transcript"
                      : "Paste Recipe Text or Gemini Response"}
                  </label>
                  <textarea
                    rows={8}
                    value={rawTextInput}
                    onChange={(e) => setRawTextInput(e.target.value)}
                    placeholder={
                      activeTab === "tiktok"
                        ? "Paste the text from the TikTok caption or video transcript here..."
                        : "Paste recipe text from Gemini, notes, or messages..."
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
                  Review & Confirm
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

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8E877C] mb-1">
                  Description / Note
                </label>
                <input
                  type="text"
                  value={previewRecipe.summary || ""}
                  onChange={(e) => setPreviewRecipe({ ...previewRecipe, summary: e.target.value })}
                  className="w-full bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#5C5851]"
                />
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

              {/* Ingredients preview */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase tracking-wider text-[#8E877C]">
                    Ingredients ({previewRecipe.ingredients?.length || 0})
                  </label>
                  <button
                    onClick={() => {
                      const newIng: Ingredient = {
                        id: `ing-${Date.now()}`,
                        name: "New ingredient",
                        originalText: "New ingredient",
                      };
                      setPreviewRecipe({
                        ...previewRecipe,
                        ingredients: [...(previewRecipe.ingredients || []), newIng],
                      });
                    }}
                    className="text-[11px] text-[#5C5851] hover:underline"
                  >
                    + add line
                  </button>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto bg-white p-3 border border-[#D8D2C6]">
                  {previewRecipe.ingredients?.map((ing, i) => (
                    <div key={ing.id} className="flex items-center gap-2 text-xs">
                      <span className="text-[#8E877C] w-4">{i + 1}.</span>
                      <input
                        type="text"
                        value={ing.originalText || ing.name}
                        onChange={(e) => {
                          const updated = [...(previewRecipe.ingredients || [])];
                          updated[i] = {
                            ...updated[i],
                            name: e.target.value,
                            originalText: e.target.value,
                          };
                          setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                        }}
                        className="flex-1 border-b border-[#F2ECE3] py-0.5 text-[#141312] focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = (previewRecipe.ingredients || []).filter((_, idx) => idx !== i);
                          setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                        }}
                        className="text-[#8E877C] hover:text-red-800"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructions preview */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase tracking-wider text-[#8E877C]">
                    Method Steps ({previewRecipe.instructions?.length || 0})
                  </label>
                  <button
                    onClick={() => {
                      const stepCount = (previewRecipe.instructions?.length || 0) + 1;
                      const newStep: InstructionStep = {
                        id: `step-${Date.now()}`,
                        stepNumber: stepCount,
                        instruction: "New step instruction",
                      };
                      setPreviewRecipe({
                        ...previewRecipe,
                        instructions: [...(previewRecipe.instructions || []), newStep],
                      });
                    }}
                    className="text-[11px] text-[#5C5851] hover:underline"
                  >
                    + add step
                  </button>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto bg-white p-3 border border-[#D8D2C6]">
                  {previewRecipe.instructions?.map((step, i) => (
                    <div key={step.id} className="flex items-start gap-2 text-xs">
                      <span className="text-[#8E877C] w-4 mt-1">{i + 1}.</span>
                      <textarea
                        rows={2}
                        value={step.instruction}
                        onChange={(e) => {
                          const updated = [...(previewRecipe.instructions || [])];
                          updated[i] = { ...updated[i], instruction: e.target.value };
                          setPreviewRecipe({ ...previewRecipe, instructions: updated });
                        }}
                        className="flex-1 border border-[#DFDAD0] p-1.5 text-[#141312] focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = (previewRecipe.instructions || []).filter((_, idx) => idx !== i);
                          setPreviewRecipe({ ...previewRecipe, instructions: updated });
                        }}
                        className="text-[#8E877C] hover:text-red-800 mt-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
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
