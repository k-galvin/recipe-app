import React, { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Check, Copy, Download, RefreshCw, Upload, X } from 'lucide-react';
import {
  getStoredSettings,
  saveSettings,
  exportRecipesAsJson,
  importRecipesFromJson,
} from '../lib/storage';
import type { Recipe } from '../types/recipe';
import {
  isSupabaseConfigured,
  fetchSupabaseRecipes,
  getSupabaseSession,
  signInWithSupabase,
  signOutSupabase,
  onSupabaseAuthChange,
} from '../lib/supabase';

interface SettingsModalProps {
  onClose: () => void;
  onRecipesUpdated: (newRecipes: Recipe[]) => void;
}

const SUPABASE_SQL = `-- Run in Supabase SQL Editor (Archival project):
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
);`;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  onRecipesUpdated,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [savedKey, setSavedKey] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const supabaseActive = isSupabaseConfigured();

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
      setAuthPassword('');
    }
  }

  async function handleSignOut() {
    await signOutSupabase();
    setSession(null);
  }

  function handleSaveKey() {
    saveSettings({ ...getStoredSettings(), geminiApiKey: apiKey.trim() || undefined });
    setSavedKey(true);
    setTimeout(() => setSavedKey(false), 2000);
  }

  function handleCopySql() {
    navigator.clipboard.writeText(SUPABASE_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  }

  function handleExport() {
    const jsonStr = exportRecipesAsJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archival-recipes-${new Date().toISOString().slice(0, 10)}.json`;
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
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
  }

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
    <div
      className="rec-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rec-modal rec-modal-sm" role="dialog" aria-modal="true" aria-label="Archive Settings">
        <div className="rec-modal-header">
          <div>
            <span className="rec-overline rec-accent">CONFIGURATION</span>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.2rem', fontWeight: 800 }}>
              Archive Settings
            </h2>
          </div>
          <button type="button" className="rec-icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="rec-modal-body">
          {/* Supabase Cloud Sync */}
          <div className="rec-settings-section">
            <div className="rec-settings-row">
              <span className="rec-overline">Supabase Cloud Sync</span>
              <span className={`rec-status-pill ${supabaseActive ? '' : 'muted'}`}>
                {supabaseActive ? 'Connected' : 'Local Only'}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '12.5px', color: '#666666', lineHeight: 1.5 }}>
              Recipes sync with <code className="rec-mono">public.mise_recipes</code> and photos
              upload to <code className="rec-mono">mise-images</code>.
            </p>

            {supabaseActive && (
              <div className="rec-auth-box">
                {session?.user ? (
                  <div className="rec-settings-row">
                    <span style={{ fontSize: '12.5px', color: '#1a1a1a' }}>
                      Signed in as <strong>{session.user.email}</strong>
                    </span>
                    <button type="button" className="rec-btn-ghost" onClick={handleSignOut}>
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSignIn}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}
                  >
                    <span style={{ fontSize: '12px', color: '#666666' }}>
                      Sign in with your Archival Supabase account to enable cloud writes and photo uploads.
                    </span>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Email"
                      required
                      className="rec-input"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="rec-input"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="rec-btn-primary"
                      style={{ alignSelf: 'flex-start' }}
                    >
                      {authLoading ? 'Signing in...' : 'Sign In'}
                    </button>
                    {authError && (
                      <span style={{ fontSize: '12px', color: '#ef4444' }}>{authError}</span>
                    )}
                  </form>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {supabaseActive && (
                <button
                  type="button"
                  className="rec-btn-secondary"
                  onClick={handleRefreshFromCloud}
                  disabled={isSyncing}
                >
                  <RefreshCw size={12} />
                  {isSyncing ? 'Syncing...' : 'Refresh from Cloud'}
                </button>
              )}
              <button type="button" className="rec-btn-secondary" onClick={handleCopySql}>
                {copiedSql ? <Check size={12} /> : <Copy size={12} />}
                {copiedSql ? 'Copied SQL' : 'Copy SQL Schema'}
              </button>
            </div>
          </div>

          {/* Optional Gemini API Key */}
          <div className="rec-settings-section">
            <div className="rec-settings-row">
              <span className="rec-overline">Optional Gemini API Key</span>
              {savedKey && <span className="rec-status-pill">Saved</span>}
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', color: '#666666', lineHeight: 1.5 }}>
              Optional Google AI Studio key stored locally for AI recipe formatting and culinary
              suggestions when offline from Vercel API routes.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza..."
                className="rec-input"
              />
              <button type="button" className="rec-btn-secondary" onClick={handleSaveKey}>
                Save
              </button>
            </div>
          </div>

          {/* Offline Backup */}
          <div className="rec-settings-section">
            <span className="rec-overline">Offline JSON Backup</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" className="rec-btn-secondary" onClick={handleExport}>
                <Download size={12} /> Download JSON
              </button>
              <label className="rec-btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={12} /> Restore JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            {importError && (
              <span style={{ fontSize: '12px', color: '#ef4444' }}>{importError}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
