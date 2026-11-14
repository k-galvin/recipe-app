"use client";

import React, { useState, useEffect } from "react";
import { getStoredSettings, saveSettings, exportRecipesAsJson, importRecipesFromJson } from "@/lib/storage";
import { INITIAL_RECIPES } from "@/data/initialRecipes";
import { Recipe } from "@/types/recipe";

interface SettingsModalProps {
  onClose: () => void;
  onRecipesUpdated: (newRecipes: Recipe[]) => void;
}

export function SettingsModal({
  onClose,
  onRecipesUpdated,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    const s = getStoredSettings();
    if (s.geminiApiKey) setApiKey(s.geminiApiKey);
  }, []);

  function handleSaveKey() {
    saveSettings({ geminiApiKey: apiKey.trim() });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  }

  function handleExport() {
    const jsonStr = exportRecipesAsJson();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `atelier-recipes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const imported = importRecipesFromJson(text);
        onRecipesUpdated(imported);
        onClose();
      } catch (err: any) {
        setImportError(err.message || "Could not parse JSON recipe backup file.");
      }
    };
    reader.readAsText(file);
  }

  function handleResetDefault() {
    if (confirm("Reset recipe repository to the Copenhagen starter collection?")) {
      onRecipesUpdated(INITIAL_RECIPES);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#141312]/30 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F4] w-full max-w-lg border border-[#DFDAD0] shadow-xl p-6 sm:p-8 space-y-6 text-[#141312]">
        <div className="flex items-center justify-between pb-3 border-b border-[#DFDAD0]">
          <h2 className="font-editorial text-2xl font-normal text-[#141312]">
            Repository Settings
          </h2>
          <button
            onClick={onClose}
            className="text-xs text-[#8E877C] hover:text-[#141312]"
          >
            ✕
          </button>
        </div>

        {/* Gemini API Key */}
        <div className="space-y-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141312]">
            Google AI Studio Key (100% Free, No Credit Card)
          </label>
          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Enables structuring of messy TikTok captions and smart culinary notes.
            Free key available at{" "}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-[#141312]"
            >
              aistudio.google.com ↗
            </a>
          </p>

          <div className="flex gap-2 pt-1">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste AI Studio API key"
              className="flex-1 bg-white border border-[#D8D2C6] px-3 py-1.5 text-xs text-[#141312] font-mono focus:border-[#141312] focus:outline-none"
            />
            <button
              onClick={handleSaveKey}
              className="px-4 py-1.5 text-xs text-[#FAF8F4] bg-[#141312] hover:bg-[#2C2A29] transition-colors"
            >
              save
            </button>
          </div>
          {savedSuccess && (
            <span className="text-[11px] text-[#5C5851] block italic">
              ✓ saved locally
            </span>
          )}
        </div>

        {/* Data Backup & Sync */}
        <div className="pt-4 border-t border-[#DFDAD0] space-y-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141312]">
            Backup & Sync Across Devices
          </label>
          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Transfer recipes between your Mac and iPhone in one click, or preserve an offline archive.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExport}
              className="px-4 py-2 text-xs text-[#141312] bg-white border border-[#D8D2C6] hover:border-[#141312] transition-colors"
            >
              download json backup
            </button>

            <label className="cursor-pointer px-4 py-2 text-xs text-[#141312] bg-white border border-[#D8D2C6] hover:border-[#141312] transition-colors inline-block">
              <span>restore from backup</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>

          {importError && (
            <p className="text-xs text-red-800">{importError}</p>
          )}
        </div>

        {/* Reset */}
        <div className="pt-4 border-t border-[#DFDAD0] flex justify-between items-center text-xs">
          <span className="text-[#8E877C]">Reset collection?</span>
          <button
            onClick={handleResetDefault}
            className="text-[#8E877C] hover:text-red-800 underline underline-offset-2"
          >
            restore starter recipes
          </button>
        </div>
      </div>
    </div>
  );
}
