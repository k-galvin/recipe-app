import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type { Recipe, Ingredient, InstructionStep } from '../types/recipe';
import { parseRecipeFromTextFallback, parseWithGemini, extractTimerMinutes } from '../lib/parser';
import { getStoredSettings } from '../lib/storage';
import { getSupabaseSession, uploadRecipeImage } from '../lib/supabase';

interface ImportModalProps {
  onClose: () => void;
  onSaveRecipe: (recipe: Recipe) => void;
  initialRecipe?: Recipe | null;
}

function formatIngredientsToText(ingredients: Ingredient[]): string {
  let out = '';
  let currentSection: string | null = null;

  for (const ing of ingredients) {
    const sec = ing.section?.trim() || null;
    if (sec !== currentSection) {
      if (out.length > 0) out += '\n';
      out += `[${sec || 'Main Ingredients'}]\n`;
      currentSection = sec;
    }
    const text = ing.originalText || ing.name || '';
    if (text) out += text + '\n';
  }
  return out.trim();
}

function parseIngredientsFromText(text: string): Ingredient[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const result: Ingredient[] = [];
  let currentSection: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeader =
      /^\[.+\]$/.test(line) ||
      /^#{1,4}\s+/.test(line) ||
      (line.endsWith(':') && !/^\d/.test(line)) ||
      line.toLowerCase().startsWith('for the ') ||
      /^(?:crust|dough|filling|glaze|frosting|sauce|dressing|topping|marinade|batter|fonduta|pasta|syrup|garnish):?$/i.test(
        line
      );

    if (isHeader) {
      const headerName = line
        .replace(/^[#*-\s]+/, '')
        .replace(/[:[\]]/g, '')
        .trim();
      currentSection =
        headerName.toLowerCase() === 'main' || headerName.toLowerCase() === 'main ingredients'
          ? null
          : headerName;
      continue;
    }

    const cleaned = line.replace(/^[•*\-\d.]+\s*/, '').trim();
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

function formatInstructionsToText(instructions: InstructionStep[]): string {
  let out = '';
  let currentSection: string | null = null;

  for (const s of instructions) {
    const sec = s.section?.trim() || null;
    if (sec && sec !== currentSection) {
      if (out.length > 0) out += '\n\n';
      out += `[${sec}]\n`;
      currentSection = sec;
    }
    if (out.length > 0 && !out.endsWith('\n\n') && !out.endsWith('\n')) {
      out += '\n\n';
    }
    out += `${s.stepNumber}. ${s.instruction}`;
  }
  return out.trim();
}

function parseInstructionsFromText(text: string): InstructionStep[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const steps: InstructionStep[] = [];
  let stepNum = 1;
  let currentSection: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeader =
      /^\[.+\]$/.test(line) ||
      /^#{1,4}\s+/.test(line) ||
      (line.endsWith(':') && !/^\d/.test(line)) ||
      /^(?:build|mix|pan prep|room-temperature|room temperature|proof|bake|de-mold|cure|assemble|prep|finish|chill|cool|serve)(?:\s+.*)?$/i.test(
        line
      );

    if (isHeader) {
      const headerName = line
        .replace(/^[#*-\s]+/, '')
        .replace(/^[:\s]+|[:\s]+$/g, '')
        .replace(/^\[|\]$/g, '')
        .trim();
      currentSection =
        headerName.toLowerCase() === 'general' || headerName.toLowerCase() === 'instructions'
          ? null
          : headerName;
      continue;
    }

    const cleaned = line.replace(/^[\d.)\-\s]+/, '').trim();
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

export const ImportModal: React.FC<ImportModalProps> = ({
  onClose,
  onSaveRecipe,
  initialRecipe,
}) => {
  const [activeTab, setActiveTab] = useState<'url' | 'text' | 'tiktok' | 'manual'>(
    initialRecipe ? 'text' : 'url'
  );
  const [urlInput, setUrlInput] = useState('');
  const [rawTextInput, setRawTextInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [previewRecipe, setPreviewRecipe] = useState<Partial<Recipe> | null>(
    initialRecipe || null
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [ingredientEditMode, setIngredientEditMode] = useState<'visual' | 'text'>('visual');
  const [ingredientBulkText, setIngredientBulkText] = useState('');

  const [instructionEditMode, setInstructionEditMode] = useState<'visual' | 'text'>('visual');
  const [instructionBulkText, setInstructionBulkText] = useState('');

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
    setUploadError(null);
    try {
      // Compresses via canvas to JPEG and uploads to Supabase Storage `mise-images` (`recipes/<filename>.jpg`)
      // Never falls back to base64 data: URLs
      const { url, error } = await uploadRecipeImage(file);
      if (url) {
        setPreviewRecipe((prev) => ({ ...prev, imageUrl: url }));
      } else {
        setUploadError(
          error || 'Could not upload photo to Supabase Storage. Sign in under Settings or paste an image URL.'
        );
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function handleImportUrl() {
    if (!urlInput.trim()) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const settings = getStoredSettings();
      const session = await getSupabaseSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
      const res = await fetch('/api/parse-url', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          url: urlInput.trim(),
          geminiKey: settings.geminiApiKey,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'URL extraction endpoint (/api/parse-url) is only active on Vercel deployments. Switch to "Paste Text" to import offline.'
        );
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse recipe from URL');
      setPreviewRecipe(data.recipe);
      if (data.recipe.ingredients) {
        setIngredientBulkText(formatIngredientsToText(data.recipe.ingredients));
      }
      if (data.recipe.instructions) {
        setInstructionBulkText(formatInstructionsToText(data.recipe.instructions));
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to load recipe from this website. Try copying the recipe text into the Paste Text tab.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleParseText() {
    if (!rawTextInput.trim()) return;
    setLoading(true);
    setErrorMessage(null);
    const settings = getStoredSettings();

    try {
      // Try serverless endpoint first
      const session = await getSupabaseSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
      const res = await fetch('/api/parse-text', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: rawTextInput,
          apiKey: settings.geminiApiKey,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.recipe) {
          setPreviewRecipe(data.recipe);
          if (data.recipe.ingredients) {
            setIngredientBulkText(formatIngredientsToText(data.recipe.ingredients));
          }
          if (data.recipe.instructions) {
            setInstructionBulkText(formatInstructionsToText(data.recipe.instructions));
          }
          return;
        }
      }
      throw new Error('Serverless parse unavailable');
    } catch {
      // Client-side fallback: try user's Gemini key directly, else local heuristic parser
      try {
        if (settings.geminiApiKey) {
          const parsed = await parseWithGemini(rawTextInput, settings.geminiApiKey);
          setPreviewRecipe(parsed);
          if (parsed.ingredients) setIngredientBulkText(formatIngredientsToText(parsed.ingredients));
          if (parsed.instructions) setInstructionBulkText(formatInstructionsToText(parsed.instructions));
          return;
        }
      } catch (gemErr) {
        console.warn('Client Gemini parse failed, using local heuristic parser:', gemErr);
      }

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
    setActiveTab('manual');
    const blank: Partial<Recipe> = {
      title: '',
      summary: '',
      source: 'Archival Kitchen',
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      servings: 2,
      tags: ['Savory'],
      ingredients: [
        { id: `ing-${Date.now()}-1`, name: '', originalText: '', section: null },
      ],
      instructions: [
        { id: `step-${Date.now()}-1`, stepNumber: 1, instruction: '' },
      ],
    };
    setPreviewRecipe(blank);
    setIngredientBulkText('');
    setInstructionBulkText('');
  }

  function toggleIngredientMode(mode: 'visual' | 'text') {
    if (mode === 'text') {
      setIngredientBulkText(formatIngredientsToText(previewRecipe?.ingredients || []));
    } else {
      const updated = parseIngredientsFromText(ingredientBulkText);
      setPreviewRecipe((prev) => (prev ? { ...prev, ingredients: updated } : null));
    }
    setIngredientEditMode(mode);
  }

  function toggleInstructionMode(mode: 'visual' | 'text') {
    if (mode === 'text') {
      setInstructionBulkText(formatInstructionsToText(previewRecipe?.instructions || []));
    } else {
      const updated = parseInstructionsFromText(instructionBulkText);
      setPreviewRecipe((prev) => (prev ? { ...prev, instructions: updated } : null));
    }
    setInstructionEditMode(mode);
  }

  function handleCommitSave() {
    if (!previewRecipe || !previewRecipe.title?.trim()) {
      setErrorMessage('Please enter a recipe title before saving.');
      return;
    }

    let finalIngredients = previewRecipe.ingredients || [];
    if (ingredientEditMode === 'text') {
      finalIngredients = parseIngredientsFromText(ingredientBulkText);
    }

    let finalInstructions = previewRecipe.instructions || [];
    if (instructionEditMode === 'text') {
      finalInstructions = parseInstructionsFromText(instructionBulkText);
    }

    const rawImage = previewRecipe.imageUrl?.trim() || '';
    const safeImageUrl = rawImage.startsWith('data:') ? '' : rawImage;

    const recipeToSave: Recipe = {
      id: initialRecipe?.id || `recipe-${Date.now()}`,
      title: previewRecipe.title.trim(),
      summary: previewRecipe.summary?.trim() || '',
      source:
        previewRecipe.source?.trim() ||
        (activeTab === 'tiktok' ? 'TikTok' : 'Archival Kitchen'),
      sourceUrl: previewRecipe.sourceUrl || (activeTab === 'url' ? urlInput.trim() : undefined),
      prepTimeMinutes: previewRecipe.prepTimeMinutes || 10,
      cookTimeMinutes: previewRecipe.cookTimeMinutes || 15,
      servings: previewRecipe.servings || 2,
      tags: previewRecipe.tags && previewRecipe.tags.length > 0 ? previewRecipe.tags : ['Savory'],
      imageUrl: safeImageUrl,
      ingredients: finalIngredients,
      instructions: finalInstructions,
      notes: previewRecipe.notes || '',
      createdAt: initialRecipe?.createdAt || new Date().toISOString(),
      favorite: initialRecipe?.favorite || false,
    };

    onSaveRecipe(recipeToSave);
    onClose();
  }

  const groupedIngredients = useMemo(() => {
    const groups: { section: string | null; items: Ingredient[] }[] = [];
    let currentGroup: { section: string | null; items: Ingredient[] } | null = null;

    for (const ing of previewRecipe?.ingredients || []) {
      const sec = ing.section || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, items: [ing] };
        groups.push(currentGroup);
      } else {
        currentGroup.items.push(ing);
      }
    }
    return groups;
  }, [previewRecipe?.ingredients]);

  const allSectionNames = useMemo(() => {
    const names = new Set<string>();
    for (const ing of previewRecipe?.ingredients || []) {
      if (ing.section?.trim()) names.add(ing.section.trim());
    }
    return Array.from(names);
  }, [previewRecipe?.ingredients]);

  return (
    <div
      className="rec-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rec-modal rec-modal-md" role="dialog" aria-modal="true" aria-label="Add or edit recipe">
        {/* Header */}
        <div className="rec-modal-header">
          <div>
            <span className="rec-overline rec-accent">
              {initialRecipe ? 'UPDATE RECORD' : 'NEW ARCHIVAL ENTRY'}
            </span>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.25rem', fontWeight: 800 }}>
              {initialRecipe ? 'Edit Recipe' : 'Add to Recipes'}
            </h2>
          </div>
          <button type="button" className="rec-icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {/* Mode Tabs */}
        {!previewRecipe && (
          <div className="rec-tabs">
            <button
              type="button"
              className={activeTab === 'url' ? 'active' : ''}
              onClick={() => setActiveTab('url')}
            >
              Web URL
            </button>
            <button
              type="button"
              className={activeTab === 'text' ? 'active' : ''}
              onClick={() => setActiveTab('text')}
            >
              Paste Text
            </button>
            <button
              type="button"
              className={activeTab === 'tiktok' ? 'active' : ''}
              onClick={() => setActiveTab('tiktok')}
            >
              Video / Caption
            </button>
            <button type="button" onClick={handleStartBlankRecipe}>
              + Manual Entry
            </button>
          </div>
        )}

        {/* Body */}
        <div className="rec-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {errorMessage && <div className="rec-alert-error">{errorMessage}</div>}

          {!previewRecipe ? (
            <>
              {activeTab === 'url' && (
                <div className="rec-field">
                  <label>Recipe Webpage URL</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://cooking.nytimes.com/... or any recipe blog"
                      className="rec-input"
                    />
                    <button
                      type="button"
                      onClick={handleImportUrl}
                      disabled={loading || !urlInput.trim()}
                      className="rec-btn-primary"
                      style={{ flexShrink: 0 }}
                    >
                      {loading ? 'Reading...' : 'Extract'}
                    </button>
                  </div>
                  <p style={{ margin: '0.35rem 0 0', fontSize: '12px', color: '#666666' }}>
                    Extracts Schema.org JSON-LD, microdata, ingredient sections, and method steps automatically.
                  </p>
                </div>
              )}

              {(activeTab === 'text' || activeTab === 'tiktok') && (
                <div className="rec-field">
                  <label>
                    {activeTab === 'tiktok'
                      ? 'Paste Caption or Video Transcript'
                      : 'Paste Recipe Text or Notes'}
                  </label>
                  <textarea
                    rows={9}
                    value={rawTextInput}
                    onChange={(e) => setRawTextInput(e.target.value)}
                    placeholder={
                      activeTab === 'tiktok'
                        ? 'Paste caption or transcript text here...'
                        : 'Paste recipe text. Section headers like [Dough] or Filling: are detected automatically.'
                    }
                    className="rec-textarea rec-mono"
                    style={{ fontSize: '12px' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={handleParseText}
                      disabled={loading || !rawTextInput.trim()}
                      className="rec-btn-primary"
                    >
                      {loading ? 'Structuring...' : 'Format Recipe'}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '0.6rem',
                  borderBottom: '1px solid rgba(0,0,0,0.08)',
                }}
              >
                <span className="rec-overline">Review &amp; Edit Fields</span>
                {!initialRecipe && (
                  <button
                    type="button"
                    className="rec-btn-ghost"
                    onClick={() => setPreviewRecipe(null)}
                  >
                    <ArrowLeft size={12} /> Back
                  </button>
                )}
              </div>

              <div className="rec-field">
                <label>Title</label>
                <input
                  type="text"
                  value={previewRecipe.title || ''}
                  onChange={(e) => setPreviewRecipe({ ...previewRecipe, title: e.target.value })}
                  placeholder="e.g. Cardamom Morning Buns"
                  className="rec-input"
                  style={{ fontWeight: 700 }}
                />
              </div>

              <div className="rec-form-grid-3">
                <div className="rec-field">
                  <label>Prep (Min)</label>
                  <input
                    type="number"
                    min={0}
                    value={previewRecipe.prepTimeMinutes ?? 10}
                    onChange={(e) =>
                      setPreviewRecipe({
                        ...previewRecipe,
                        prepTimeMinutes: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="rec-input"
                  />
                </div>
                <div className="rec-field">
                  <label>Cook (Min)</label>
                  <input
                    type="number"
                    min={0}
                    value={previewRecipe.cookTimeMinutes ?? 15}
                    onChange={(e) =>
                      setPreviewRecipe({
                        ...previewRecipe,
                        cookTimeMinutes: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="rec-input"
                  />
                </div>
                <div className="rec-field">
                  <label>Portions</label>
                  <input
                    type="number"
                    min={1}
                    value={previewRecipe.servings ?? 2}
                    onChange={(e) =>
                      setPreviewRecipe({
                        ...previewRecipe,
                        servings: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="rec-input"
                  />
                </div>
              </div>

              <div className="rec-form-grid-2">
                <div className="rec-field">
                  <label>Source / Publication</label>
                  <input
                    type="text"
                    value={previewRecipe.source || ''}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, source: e.target.value })}
                    placeholder="e.g. NYT Cooking, Archival Kitchen"
                    className="rec-input"
                  />
                </div>
                <div className="rec-field">
                  <label>Original Link (URL)</label>
                  <input
                    type="url"
                    value={previewRecipe.sourceUrl || ''}
                    onChange={(e) =>
                      setPreviewRecipe({ ...previewRecipe, sourceUrl: e.target.value })
                    }
                    placeholder="https://..."
                    className="rec-input"
                  />
                </div>
              </div>

              <div className="rec-form-grid-2">
                <div className="rec-field">
                  <label>Category Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={(previewRecipe.tags || []).join(', ')}
                    onChange={(e) =>
                      setPreviewRecipe({
                        ...previewRecipe,
                        tags: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Morning, Bread, Pastry, Sweets, Savory"
                    className="rec-input"
                  />
                </div>
                <div className="rec-field">
                  <label>Editorial Subtitle / Summary</label>
                  <input
                    type="text"
                    value={previewRecipe.summary || ''}
                    onChange={(e) => setPreviewRecipe({ ...previewRecipe, summary: e.target.value })}
                    placeholder="Brief culinary note..."
                    className="rec-input"
                  />
                </div>
              </div>

              {/* Photo Upload (Supabase Storage mise-images, compressed JPEG, NO base64) */}
              <div className="rec-field">
                <label>Dish Photograph</label>
                <div className="rec-photo-row">
                  {previewRecipe.imageUrl && (
                    <div className="rec-photo-thumb">
                      <img src={previewRecipe.imageUrl} alt="Recipe preview" />
                    </div>
                  )}
                  <div className="rec-photo-controls">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <label className="rec-btn-secondary" style={{ cursor: 'pointer' }}>
                        <ImagePlus size={12} />
                        <span>{uploadingImage ? 'Compressing & Uploading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileSelect}
                          style={{ display: 'none' }}
                          disabled={uploadingImage}
                        />
                      </label>
                      {previewRecipe.imageUrl && (
                        <button
                          type="button"
                          className="rec-btn-ghost danger"
                          onClick={() => setPreviewRecipe({ ...previewRecipe, imageUrl: '' })}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={previewRecipe.imageUrl || ''}
                      onChange={(e) =>
                        setPreviewRecipe({ ...previewRecipe, imageUrl: e.target.value })
                      }
                      placeholder="or paste image URL: https://..."
                      className="rec-input"
                    />
                    {uploadError && (
                      <span style={{ fontSize: '11.5px', color: '#ef4444' }}>{uploadError}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Ingredients Editor */}
              <div className="rec-field">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <label>Ingredients ({previewRecipe.ingredients?.length || 0})</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="rec-segmented">
                      <button
                        type="button"
                        className={ingredientEditMode === 'visual' ? 'active' : ''}
                        onClick={() => toggleIngredientMode('visual')}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        className={ingredientEditMode === 'text' ? 'active' : ''}
                        onClick={() => toggleIngredientMode('text')}
                      >
                        Text
                      </button>
                    </div>
                    {ingredientEditMode === 'visual' && (
                      <>
                        <button
                          type="button"
                          className="rec-btn-ghost"
                          onClick={() => {
                            const newSection = window.prompt(
                              'Section name (e.g. Dough, Filling, Glaze):'
                            );
                            if (newSection && newSection.trim()) {
                              const newIng: Ingredient = {
                                id: `ing-${Date.now()}`,
                                name: '',
                                originalText: '',
                                section: newSection.trim(),
                              };
                              setPreviewRecipe({
                                ...previewRecipe,
                                ingredients: [...(previewRecipe.ingredients || []), newIng],
                              });
                            }
                          }}
                        >
                          + Section
                        </button>
                        <button
                          type="button"
                          className="rec-btn-ghost"
                          onClick={() => {
                            const lastSection =
                              previewRecipe.ingredients?.slice(-1)[0]?.section || null;
                            const newIng: Ingredient = {
                              id: `ing-${Date.now()}`,
                              name: '',
                              originalText: '',
                              section: lastSection,
                            };
                            setPreviewRecipe({
                              ...previewRecipe,
                              ingredients: [...(previewRecipe.ingredients || []), newIng],
                            });
                          }}
                        >
                          <Plus size={11} /> Item
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {ingredientEditMode === 'text' ? (
                  <textarea
                    rows={8}
                    value={ingredientBulkText}
                    onChange={(e) => setIngredientBulkText(e.target.value)}
                    placeholder={`[Dough]\n300g flour\n150g cold butter\n\n[Filling]\n4 apples`}
                    className="rec-textarea rec-mono"
                    style={{ fontSize: '12px' }}
                  />
                ) : (
                  <div className="rec-editor-box">
                    {groupedIngredients.length === 0 ? (
                      <div style={{ textAlign: 'center', fontSize: '12px', color: '#888888', padding: '1rem' }}>
                        No ingredients yet. Add an item or switch to Text mode.
                      </div>
                    ) : (
                      groupedIngredients.map((group, gIdx) => (
                        <div key={gIdx} className="rec-editor-group">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="text"
                              value={group.section || ''}
                              onChange={(e) => {
                                const newSec = e.target.value || null;
                                const updated = (previewRecipe.ingredients || []).map((ing) =>
                                  group.items.some((item) => item.id === ing.id)
                                    ? { ...ing, section: newSec }
                                    : ing
                                );
                                setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                              }}
                              placeholder="Section (optional, e.g. Dough)"
                              className="rec-input"
                              style={{ fontSize: '11.5px', padding: '0.35rem 0.55rem' }}
                            />
                            <button
                              type="button"
                              className="rec-btn-ghost"
                              onClick={() => {
                                const newIng: Ingredient = {
                                  id: `ing-${Date.now()}`,
                                  name: '',
                                  originalText: '',
                                  section: group.section,
                                };
                                const lastItem = group.items[group.items.length - 1];
                                const all = [...(previewRecipe.ingredients || [])];
                                const lastIdx = all.findIndex((i) => i.id === lastItem.id);
                                all.splice(lastIdx + 1, 0, newIng);
                                setPreviewRecipe({ ...previewRecipe, ingredients: all });
                              }}
                            >
                              + Row
                            </button>
                          </div>

                          {group.items.map((ing) => {
                            const overallIndex = (previewRecipe.ingredients || []).findIndex(
                              (i) => i.id === ing.id
                            );
                            return (
                              <div key={ing.id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                <span className="rec-mono" style={{ fontSize: '10px', color: '#888888', width: '18px' }}>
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
                                  className="rec-input"
                                  style={{ padding: '0.4rem 0.6rem', fontSize: '12.5px' }}
                                />
                                {allSectionNames.length > 0 && (
                                  <select
                                    value={ing.section || ''}
                                    onChange={(e) => {
                                      const newSec = e.target.value || null;
                                      const updated = [...(previewRecipe.ingredients || [])];
                                      updated[overallIndex] = {
                                        ...updated[overallIndex],
                                        section: newSec,
                                      };
                                      setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                    }}
                                    className="rec-select"
                                    style={{ width: '110px', padding: '0.4rem', fontSize: '11px' }}
                                  >
                                    <option value="">No section</option>
                                    {allSectionNames.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <button
                                  type="button"
                                  className="rec-btn-ghost danger"
                                  onClick={() => {
                                    const updated = (previewRecipe.ingredients || []).filter(
                                      (i) => i.id !== ing.id
                                    );
                                    setPreviewRecipe({ ...previewRecipe, ingredients: updated });
                                  }}
                                  aria-label="Delete ingredient"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Instructions Editor */}
              <div className="rec-field">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <label>Method Steps ({previewRecipe.instructions?.length || 0})</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="rec-segmented">
                      <button
                        type="button"
                        className={instructionEditMode === 'visual' ? 'active' : ''}
                        onClick={() => toggleInstructionMode('visual')}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        className={instructionEditMode === 'text' ? 'active' : ''}
                        onClick={() => toggleInstructionMode('text')}
                      >
                        Text
                      </button>
                    </div>
                    {instructionEditMode === 'visual' && (
                      <button
                        type="button"
                        className="rec-btn-ghost"
                        onClick={() => {
                          const stepCount = (previewRecipe.instructions?.length || 0) + 1;
                          const newStep: InstructionStep = {
                            id: `step-${Date.now()}`,
                            stepNumber: stepCount,
                            instruction: '',
                          };
                          setPreviewRecipe({
                            ...previewRecipe,
                            instructions: [...(previewRecipe.instructions || []), newStep],
                          });
                        }}
                      >
                        <Plus size={11} /> Step
                      </button>
                    )}
                  </div>
                </div>

                {instructionEditMode === 'text' ? (
                  <textarea
                    rows={7}
                    value={instructionBulkText}
                    onChange={(e) => setInstructionBulkText(e.target.value)}
                    placeholder={`1. Mix dry ingredients.\n\n2. Bake at 375F for 25 minutes.`}
                    className="rec-textarea rec-mono"
                    style={{ fontSize: '12px' }}
                  />
                ) : (
                  <div className="rec-editor-box">
                    {(previewRecipe.instructions || []).map((step, i) => (
                      <div key={step.id} className="rec-editor-group">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                            <span className="rec-mono" style={{ fontSize: '10px', color: '#0047ab', fontWeight: 700 }}>
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <input
                              type="text"
                              value={step.section || ''}
                              onChange={(e) => {
                                const updated = [...(previewRecipe.instructions || [])];
                                updated[i] = { ...updated[i], section: e.target.value || null };
                                setPreviewRecipe({ ...previewRecipe, instructions: updated });
                              }}
                              placeholder="Phase header (optional)"
                              className="rec-input"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '11.5px', maxWidth: '240px' }}
                            />
                          </div>
                          <button
                            type="button"
                            className="rec-btn-ghost danger"
                            onClick={() => {
                              const updated = (previewRecipe.instructions || [])
                                .filter((_, idx) => idx !== i)
                                .map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
                              setPreviewRecipe({ ...previewRecipe, instructions: updated });
                            }}
                            aria-label="Delete step"
                          >
                            <Trash2 size={12} />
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
                          className="rec-textarea"
                          style={{ fontSize: '12.5px', padding: '0.45rem 0.6rem' }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="rec-field">
                <label>Kitchen Notes &amp; Substitutions (Optional)</label>
                <textarea
                  rows={2}
                  value={previewRecipe.notes || ''}
                  onChange={(e) => setPreviewRecipe({ ...previewRecipe, notes: e.target.value })}
                  placeholder="Optional baker's notes, storage tips, or variations..."
                  className="rec-textarea"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {previewRecipe && (
          <div className="rec-modal-footer">
            <button type="button" className="rec-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="rec-btn-primary" onClick={handleCommitSave}>
              Save to Archive
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
