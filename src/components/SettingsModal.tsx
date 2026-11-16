"use client";

import React, { useState, useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { getStoredSettings, saveSettings, exportRecipesAsJson, importRecipesFromJson } from "@/lib/storage";
import { Recipe } from "@/types/recipe";
import {
  isSupabaseConfigured,
  fetchSupabaseRecipes,
  getSupabaseSession,
  signInWithSupabase,
  signOutSupabase,
  onSupabaseAuthChange,
} from "@/lib/supabase";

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
  const [session, setSession] = useState<Session | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const supabaseActive = isSupabaseConfigured();

  const supabaseSql = `-- Run this in your Supabase SQL Editor:
-- Locks mise_recipes and mise-images writes to your specific user UUID.

CREATE TABLE IF NOT EXISTS public.mise_recipes (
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

ALTER TABLE public.mise_recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon all on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Public read access on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner insert on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner update on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner delete on mise_recipes" ON public.mise_recipes;

CREATE POLICY "Public read access on mise_recipes"
ON public.mise_recipes FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Owner insert on mise_recipes"
ON public.mise_recipes FOR INSERT TO authenticated
WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner update on mise_recipes"
ON public.mise_recipes FOR UPDATE TO authenticated
USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner delete on mise_recipes"
ON public.mise_recipes FOR DELETE TO authenticated
USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Public read access on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner insert on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner update on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner delete on mise-images" ON storage.objects;

CREATE POLICY "Public read access on mise-images"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'mise-images');

CREATE POLICY "Owner insert on mise-images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'mise-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner update on mise-images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'mise-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
WITH CHECK (bucket_id = 'mise-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner delete on mise-images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'mise-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);`;

  useEffect(() => {
    const s = getStoredSettings();
    if (s.geminiApiKey) setApiKey(s.geminiApiKey);
    if (supabaseActive) {
      getSupabaseSession().then(setSession);
      return onSupabaseAuthChange(setSession);
    }
  }, [supabaseActive]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword) return;
    setAuthLoading(true);
    setAuthError(null);
    const { session: newSession, error } = await signInWithSupabase(authEmail, authPassword);
    setAuthLoading(false);
    if (error) {
      setAuthError(error);
    } else {
      setSession(newSession);
      setAuthPassword("");
    }
  }

  async function handleSignOut() {
    await signOutSupabase();
    setSession(null);
  }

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

          {supabaseActive && (
            <div className="bg-[#F1EFEA] border border-[#DFDAD0] p-3.5 space-y-2.5">
              {session?.user ? (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#5C5851] truncate">
                    Signed in as <span className="text-[#141312] font-medium">{session.user.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-xs text-[#8E877C] hover:text-[#141312] underline underline-offset-2 shrink-0"
                  >
                    sign out
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSignIn} className="space-y-2">
                  <p className="text-[11px] text-[#5C5851] font-light">
                    Sign in with your Supabase account to enable cloud writes &amp; image uploads.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Email"
                      required
                      className="flex-1 bg-white border border-[#DFDAD0] px-2.5 py-1.5 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="flex-1 bg-white border border-[#DFDAD0] px-2.5 py-1.5 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="px-3.5 py-1.5 text-xs bg-[#141312] text-[#FAF8F4] hover:bg-[#2C2A29] disabled:opacity-50 shrink-0"
                    >
                      {authLoading ? "..." : "sign in"}
                    </button>
                  </div>
                  {authError && (
                    <p className="text-[11px] text-red-800">{authError}</p>
                  )}
                </form>
              )}
            </div>
          )}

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
