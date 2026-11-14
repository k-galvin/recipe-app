"use client";

import React, { useState, useEffect } from "react";
import { getStoredSettings, saveSettings, exportRecipesAsJson, importRecipesFromJson } from "@/lib/storage";
import { Recipe } from "@/types/recipe";
import { isSupabaseConfigured, fetchSupabaseRecipes } from "@/lib/supabase";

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
  const [copiedSql, setCopiedSql] = useState(false);

  const supabaseActive = isSupabaseConfigured();

  const supabaseSql = `-- Run this in your Supabase SQL Editor for your Archival project:
-- It creates a isolated table named 'mise_recipes' that will never interfere with other tables.

CREATE TABLE IF NOT EXISTS mise_recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  source TEXT,
  source_url TEXT,
  prep_time_minutes INTEGER DEFAULT 0,
  cook_time_minutes INTEGER DEFAULT 0,
  servings INTEGER DEFAULT 2,
  tags JSONB DEFAULT '[]'::jsonb,
  image_url TEXT,
  ingredients JSONB DEFAULT '[]'::jsonb,
  instructions JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable public read/write access for your personal app
ALTER TABLE mise_recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon all on mise_recipes"
ON mise_recipes
FOR ALL
TO anon
USING (true)
WITH CHECK (true);`;

  useEffect(() => {
    const s = getStoredSettings();
    if (s.geminiApiKey) setApiKey(s.geminiApiKey);
  }, []);

  function handleSaveKey() {
    saveSettings({ geminiApiKey: apiKey.trim() });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  }

  function handleCopySql() {
    navigator.clipboard.writeText(supabaseSql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  }

  function handleExport() {
    const jsonStr = exportRecipesAsJson();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mise-recipes-${new Date().toISOString().slice(0, 10)}.json`;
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

  const [isSyncing, setIsSyncing] = useState(false);

  async function handleRefreshFromCloud() {
    if (!supabaseActive) return;
    setIsSyncing(true);
    const remote = await fetchSupabaseRecipes();
    setIsSyncing(false);
    if (remote) {
      onRecipesUpdated(remote);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#141312]/30 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F4] w-full max-w-lg border border-[#DFDAD0] shadow-xl p-6 sm:p-8 space-y-6 text-[#141312] max-h-[90vh] overflow-y-auto">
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

        {/* Gemini AI Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141312]">
              Gemini AI Engine
            </label>
            <span className="text-[10px] uppercase tracking-wider text-[#5B6651] font-medium">
              ✓ Active via server
            </span>
          </div>
          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Google AI Studio free key is active. Mise automatically parses TikTok video descriptions, web links, and provides culinary pairing notes.
          </p>
        </div>

        {/* Supabase Archival Project Sync */}
        <div className="pt-4 border-t border-[#DFDAD0] space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141312]">
              Supabase Cloud Sync (Archival Project)
            </label>
            <span className={`text-[10px] uppercase tracking-wider font-medium ${supabaseActive ? "text-[#5B6651]" : "text-[#8E877C]"}`}>
              {supabaseActive ? "✓ Connected" : "Local Storage Mode"}
            </span>
          </div>

          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Mise stores recipes in an isolated table named <code className="bg-[#EFECE5] px-1 py-0.5 rounded text-[11px] text-[#141312]">mise_recipes</code>, safely alongside your existing tables without touching any other data.
          </p>

          <div className="pt-1">
            <button
              onClick={handleCopySql}
              className="px-3.5 py-1.5 text-xs text-[#141312] bg-white border border-[#DFDAD0] hover:border-[#141312] transition-colors inline-flex items-center gap-1.5"
            >
              <span>{copiedSql ? "✓ Copied to clipboard" : "Copy Supabase SQL Setup Script"}</span>
            </button>
          </div>
        </div>

        {/* Manual Backup & Transfer */}
        <div className="pt-4 border-t border-[#DFDAD0] space-y-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141312]">
            Offline Backup & Transfer
          </label>
          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Export a full JSON backup file to move recipes or keep a physical snapshot.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExport}
              className="px-4 py-2 text-xs text-[#141312] bg-white border border-[#DFDAD0] hover:border-[#141312] transition-colors"
            >
              download json backup
            </button>

            <label className="cursor-pointer px-4 py-2 text-xs text-[#141312] bg-white border border-[#DFDAD0] hover:border-[#141312] transition-colors inline-block">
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

        {/* Cloud Sync Status */}
        {supabaseActive && (
          <div className="pt-4 border-t border-[#DFDAD0] flex justify-between items-center text-xs">
            <span className="text-[#5C5851]">Database: Supabase Archival</span>
            <button
              onClick={handleRefreshFromCloud}
              disabled={isSyncing}
              className="text-[#141312] hover:text-[#5B6651] underline underline-offset-2 disabled:opacity-50"
            >
              {isSyncing ? "refreshing..." : "refresh recipes from cloud"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
